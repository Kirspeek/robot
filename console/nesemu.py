"""A tiny NES emulator for testing robot.nes: the 6502 CPU, the PPU's memory (no timing), the controller, and a picture of
the screen (background + sprites) as PNG. Enough to play the game frame by frame and look at it."""
import struct
import zlib
from asm6502 import DECODE

# the usual NES colours (2C02), RGB
NES_RGB = [
    0x666666, 0x002A88, 0x1412A7, 0x3B00A4, 0x5C007E, 0x6E0040, 0x6C0600, 0x561D00, 0x333500, 0x0B4800, 0x005200, 0x004F08, 0x00404D, 0, 0, 0,
    0xADADAD, 0x155FD9, 0x4240FF, 0x7527FE, 0xA01ACC, 0xB71E7B, 0xB53120, 0x994E00, 0x6B6D00, 0x388700, 0x0C9300, 0x008F32, 0x007C8D, 0, 0, 0,
    0xFFFEFF, 0x64B0FF, 0x9290FF, 0xC676FF, 0xF36AFF, 0xFE6ECC, 0xFE8170, 0xEA9E22, 0xBCBE00, 0x88D800, 0x5CE430, 0x45E082, 0x48CDDE, 0x4F4F4F, 0, 0,
    0xFFFEFF, 0xC0DFFF, 0xD3D2FF, 0xE8C8FF, 0xFBC2FF, 0xFEC4EA, 0xFECCC5, 0xF7D8A5, 0xE4E594, 0xCFEF96, 0xBDF4AB, 0xB3F3CC, 0xB5EBF2, 0xB8B8B8, 0, 0,
]


class NES:
    def __init__(self, rom):
        assert rom[:4] == b'NES\x1a'
        n_prg, n_chr = rom[4], rom[5]
        self.prg = rom[16:16 + n_prg * 0x4000]
        self.chr = rom[16 + n_prg * 0x4000:16 + n_prg * 0x4000 + n_chr * 0x2000]
        self.ram = bytearray(0x800)
        self.vram = bytearray(0x1000)
        self.pal = bytearray(32)
        self.oam = bytearray(256)
        self.ctrl = self.mask = 0
        self.vaddr = 0
        self.latch = 0
        self.pad = 0          # buttons held: A B Select Start Up Down Left Right = bit 7..0
        self.pad_shift = 0
        self.apu_writes = 0
        self.a = self.x = self.y = 0
        self.sp = 0xFD
        self.p = 0x24
        self.pc = self.r16(0xFFFC)
        self.steps = 0

    # ---- memory
    def rd(self, a):
        a &= 0xFFFF
        if a < 0x2000:
            return self.ram[a & 0x7FF]
        if a < 0x4000:
            r = a & 7
            if r == 2:
                self.latch = 0
                return 0x80        # always «in vblank»: the waiting loops pass at once
            if r == 7:
                v = self.vram_rd(self.vaddr)
                self.vaddr = (self.vaddr + (32 if self.ctrl & 4 else 1)) & 0x3FFF
                return v
            return 0
        if a == 0x4016:
            v = (self.pad_shift >> 7) & 1
            self.pad_shift = (self.pad_shift << 1) & 0xFF
            return v | 0x40
        if a >= 0x8000:
            return self.prg[(a - 0x8000) % len(self.prg)]
        return 0

    def wr(self, a, v):
        a &= 0xFFFF
        v &= 0xFF
        if a < 0x2000:
            self.ram[a & 0x7FF] = v
        elif a < 0x4000:
            r = a & 7
            if r == 0:
                self.ctrl = v
            elif r == 1:
                self.mask = v
            elif r == 6:
                if self.latch == 0:
                    self.vaddr = (self.vaddr & 0xFF) | ((v & 0x3F) << 8)
                else:
                    self.vaddr = (self.vaddr & 0xFF00) | v
                self.latch ^= 1
            elif r == 5:
                self.latch ^= 1
            elif r == 7:
                self.vram_wr(self.vaddr, v)
                self.vram_writes += 1
                self.vaddr = (self.vaddr + (32 if self.ctrl & 4 else 1)) & 0x3FFF
        elif a == 0x4014:
            base = v << 8
            for i in range(256):
                self.oam[i] = self.rd(base + i)
        elif a == 0x4016:
            if v & 1:
                self.pad_shift = self.pad
        elif 0x4000 <= a < 0x4018:
            self.apu_writes += 1

    vram_writes = 0

    def vram_index(self, a):
        a &= 0x3FFF
        if a >= 0x3F00:
            i = a & 0x1F
            if i in (0x10, 0x14, 0x18, 0x1C):
                i -= 0x10
            return ('pal', i)
        if a >= 0x2000:
            a = 0x2000 + (a - 0x2000) % 0x1000
            # vertical mirroring: $2800 = $2000, $2C00 = $2400
            off = a - 0x2000
            return ('nt', off & 0x7FF)
        return ('chr', a)

    def vram_rd(self, a):
        k, i = self.vram_index(a)
        return self.pal[i] if k == 'pal' else self.vram[i] if k == 'nt' else self.chr[i]

    def vram_wr(self, a, v):
        k, i = self.vram_index(a)
        if k == 'pal':
            self.pal[i] = v
        elif k == 'nt':
            self.vram[i] = v

    def r16(self, a):
        return self.rd(a) | (self.rd(a + 1) << 8)

    # ---- CPU
    def push(self, v):
        self.ram[0x100 + self.sp] = v & 0xFF
        self.sp = (self.sp - 1) & 0xFF

    def pull(self):
        self.sp = (self.sp + 1) & 0xFF
        return self.ram[0x100 + self.sp]

    def nz(self, v):
        v &= 0xFF
        self.p = (self.p & ~0x82) | (v & 0x80) | (0x02 if v == 0 else 0)
        return v

    def nmi(self):
        self.push(self.pc >> 8)
        self.push(self.pc & 0xFF)
        self.push((self.p | 0x20) & ~0x10)
        self.p |= 0x04
        self.pc = self.r16(0xFFFA)

    def step(self):
        op = self.rd(self.pc)
        if op not in DECODE:
            raise RuntimeError(f'unknown opcode {op:02X} at {self.pc:04X}')
        mn, mode = DECODE[op]
        pc = self.pc
        b1 = self.rd(pc + 1)
        w = b1 | (self.rd(pc + 2) << 8)
        size = {'imp': 1, 'acc': 1, 'imm': 2, 'zp': 2, 'zpx': 2, 'zpy': 2, 'abs': 3, 'absx': 3, 'absy': 3, 'ind': 3, 'indx': 2, 'indy': 2, 'rel': 2}[mode]
        self.pc = (pc + size) & 0xFFFF
        self.steps += 1
        addr = None
        if mode == 'zp':
            addr = b1
        elif mode == 'zpx':
            addr = (b1 + self.x) & 0xFF
        elif mode == 'zpy':
            addr = (b1 + self.y) & 0xFF
        elif mode == 'abs':
            addr = w
        elif mode == 'absx':
            addr = (w + self.x) & 0xFFFF
        elif mode == 'absy':
            addr = (w + self.y) & 0xFFFF
        elif mode == 'indx':
            z = (b1 + self.x) & 0xFF
            addr = self.ram[z] | (self.ram[(z + 1) & 0xFF] << 8)
        elif mode == 'indy':
            addr = ((self.ram[b1] | (self.ram[(b1 + 1) & 0xFF] << 8)) + self.y) & 0xFFFF
        elif mode == 'ind':
            addr = self.rd(w) | (self.rd((w & 0xFF00) | ((w + 1) & 0xFF)) << 8)
        val = lambda: b1 if mode == 'imm' else self.a if mode == 'acc' else self.rd(addr)
        C = self.p & 1

        def setc(c):
            self.p = (self.p & ~1) | (1 if c else 0)

        if mn == 'lda': self.a = self.nz(val())
        elif mn == 'ldx': self.x = self.nz(val())
        elif mn == 'ldy': self.y = self.nz(val())
        elif mn == 'sta': self.wr(addr, self.a)
        elif mn == 'stx': self.wr(addr, self.x)
        elif mn == 'sty': self.wr(addr, self.y)
        elif mn in ('adc', 'sbc'):
            m = val()
            if mn == 'sbc':
                m ^= 0xFF
            r = self.a + m + C
            v = (~(self.a ^ m) & (self.a ^ r) & 0x80)
            self.p = (self.p & ~0x40) | (0x40 if v else 0)
            setc(r > 0xFF)
            self.a = self.nz(r)
        elif mn == 'and': self.a = self.nz(self.a & val())
        elif mn == 'ora': self.a = self.nz(self.a | val())
        elif mn == 'eor': self.a = self.nz(self.a ^ val())
        elif mn in ('cmp', 'cpx', 'cpy'):
            reg = {'cmp': self.a, 'cpx': self.x, 'cpy': self.y}[mn]
            m = val()
            setc(reg >= m)
            self.nz(reg - m)
        elif mn == 'bit':
            m = val()
            self.p = (self.p & ~0xC2) | (m & 0xC0) | (0x02 if (self.a & m) == 0 else 0)
        elif mn in ('asl', 'lsr', 'rol', 'ror'):
            m = val()
            if mn == 'asl': r = m << 1; setc(m & 0x80)
            elif mn == 'lsr': r = m >> 1; setc(m & 1)
            elif mn == 'rol': r = (m << 1) | C; setc(m & 0x80)
            else: r = (m >> 1) | (C << 7); setc(m & 1)
            r = self.nz(r)
            if mode == 'acc': self.a = r
            else: self.wr(addr, r)
        elif mn in ('inc', 'dec'):
            r = self.nz(self.rd(addr) + (1 if mn == 'inc' else -1))
            self.wr(addr, r)
        elif mn == 'inx': self.x = self.nz(self.x + 1)
        elif mn == 'iny': self.y = self.nz(self.y + 1)
        elif mn == 'dex': self.x = self.nz(self.x - 1)
        elif mn == 'dey': self.y = self.nz(self.y - 1)
        elif mn == 'tax': self.x = self.nz(self.a)
        elif mn == 'tay': self.y = self.nz(self.a)
        elif mn == 'txa': self.a = self.nz(self.x)
        elif mn == 'tya': self.a = self.nz(self.y)
        elif mn == 'tsx': self.x = self.nz(self.sp)
        elif mn == 'txs': self.sp = self.x
        elif mn == 'pha': self.push(self.a)
        elif mn == 'php': self.push(self.p | 0x30)
        elif mn == 'pla': self.a = self.nz(self.pull())
        elif mn == 'plp': self.p = (self.pull() & ~0x10) | 0x20
        elif mn == 'jmp': self.pc = addr
        elif mn == 'jsr':
            r = (pc + 2) & 0xFFFF
            self.push(r >> 8)
            self.push(r & 0xFF)
            self.pc = addr
        elif mn == 'rts':
            lo = self.pull(); hi = self.pull()
            self.pc = ((hi << 8) | lo) + 1
        elif mn == 'rti':
            self.p = (self.pull() & ~0x10) | 0x20
            lo = self.pull(); hi = self.pull()
            self.pc = (hi << 8) | lo
        elif mode == 'rel':
            flag = {'bcc': (1, 0), 'bcs': (1, 1), 'bne': (2, 0), 'beq': (2, 2), 'bpl': (0x80, 0), 'bmi': (0x80, 0x80), 'bvc': (0x40, 0), 'bvs': (0x40, 0x40)}[mn]
            if (self.p & flag[0]) == flag[1]:
                self.pc = (self.pc + (b1 - 256 if b1 & 0x80 else b1)) & 0xFFFF
        elif mn == 'clc': setc(0)
        elif mn == 'sec': setc(1)
        elif mn == 'cli': self.p &= ~4
        elif mn == 'sei': self.p |= 4
        elif mn == 'cld': self.p &= ~8
        elif mn == 'sed': self.p |= 8
        elif mn == 'clv': self.p &= ~0x40
        elif mn == 'nop': pass
        else:
            raise RuntimeError('not done: ' + mn)

    def frame(self, wait_pc, limit=200000):
        """Run the game until it waits for the next frame (at wait_pc with its flag clear), then the NMI. Returns
        (instructions of the game's frame, instructions of the NMI, PPU writes in the NMI)."""
        n0 = self.steps
        while True:
            self.step()
            if self.pc == wait_pc and self.ram[0] == 0:
                break
            if self.steps - n0 > limit:
                raise RuntimeError(f'frame never ends, pc={self.pc:04X}')
        game = self.steps - n0
        if not self.ctrl & 0x80:
            return game, 0, 0
        n1, w1 = self.steps, self.vram_writes
        sp = self.sp
        self.nmi()
        while not (self.sp == sp and self.pc == wait_pc):
            self.step()
            if self.steps - n1 > limit:
                raise RuntimeError('NMI never returns')
        return game, self.steps - n1, self.vram_writes - w1

    # ---- picture
    def tile_px(self, table, t, x, y):
        base = table + t * 16
        lo, hi = self.chr[base + y], self.chr[base + 8 + y]
        b = 7 - x
        return ((lo >> b) & 1) | (((hi >> b) & 1) << 1)

    def screen(self):
        img = [[0] * 256 for _ in range(240)]
        bgt = 0x1000 if self.ctrl & 0x10 else 0
        spt = 0x1000 if self.ctrl & 0x08 else 0
        for ty in range(30):
            for tx in range(32):
                t = self.vram[ty * 32 + tx]
                at = self.vram[0x3C0 + (ty // 4) * 8 + tx // 4]
                pal = (at >> (((ty % 4) // 2) * 4 + ((tx % 4) // 2) * 2)) & 3
                for y in range(8):
                    for x in range(8):
                        c = self.tile_px(bgt, t, x, y)
                        img[ty * 8 + y][tx * 8 + x] = self.pal[pal * 4 + c] if c else self.pal[0]
        for i in range(63, -1, -1):
            sy, t, at, sx = self.oam[i * 4:i * 4 + 4]
            if sy >= 0xEF:
                continue
            for y in range(8):
                for x in range(8):
                    xx, yy = (7 - x if at & 0x40 else x), (7 - y if at & 0x80 else y)
                    c = self.tile_px(spt, t, xx, yy)
                    px, py = sx + x, sy + 1 + y
                    if c and px < 256 and py < 240:
                        img[py][px] = self.pal[16 + (at & 3) * 4 + c]
        return img

    def png(self, path, scale=2):
        img = self.screen()
        raw = bytearray()
        for row in img:
            line = bytearray([0])
            for c in row:
                rgb = NES_RGB[c & 0x3F]
                line += bytes([(rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255]) * scale
            for _ in range(scale):
                raw += line
        w, h = 256 * scale, 240 * scale
        chunk = lambda k, d: struct.pack('>I', len(d)) + k + d + struct.pack('>I', zlib.crc32(k + d) & 0xFFFFFFFF)
        data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
        with open(path, 'wb') as f:
            f.write(data)
