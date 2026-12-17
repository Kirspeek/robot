"""A small two-pass 6502 assembler, enough for the NES game in game.py.

Syntax: `label:`, `NAME = expr`, `.org expr`, `.byte a, b, ...`, `.word a, ...`, `.res n`, comments after `;`.
Operands: `#expr`, `expr`, `expr,x`, `expr,y`, `(expr,x)`, `(expr),y`, `(expr)` (jmp only), `a` (accumulator).
Expressions: numbers ($hex, %bin, decimal), names, + - * / & |, parentheses, `<expr` (low byte), `>expr` (high byte).
A name known before its use with a value under 256 makes zero-page addressing when the instruction has it.
"""
import re

OPS = {
    'adc': {'imm': 0x69, 'zp': 0x65, 'zpx': 0x75, 'abs': 0x6D, 'absx': 0x7D, 'absy': 0x79, 'indx': 0x61, 'indy': 0x71},
    'and': {'imm': 0x29, 'zp': 0x25, 'zpx': 0x35, 'abs': 0x2D, 'absx': 0x3D, 'absy': 0x39, 'indx': 0x21, 'indy': 0x31},
    'asl': {'acc': 0x0A, 'zp': 0x06, 'zpx': 0x16, 'abs': 0x0E, 'absx': 0x1E},
    'bcc': {'rel': 0x90}, 'bcs': {'rel': 0xB0}, 'beq': {'rel': 0xF0}, 'bmi': {'rel': 0x30},
    'bne': {'rel': 0xD0}, 'bpl': {'rel': 0x10}, 'bvc': {'rel': 0x50}, 'bvs': {'rel': 0x70},
    'bit': {'zp': 0x24, 'abs': 0x2C},
    'brk': {'imp': 0x00},
    'clc': {'imp': 0x18}, 'cld': {'imp': 0xD8}, 'cli': {'imp': 0x58}, 'clv': {'imp': 0xB8},
    'cmp': {'imm': 0xC9, 'zp': 0xC5, 'zpx': 0xD5, 'abs': 0xCD, 'absx': 0xDD, 'absy': 0xD9, 'indx': 0xC1, 'indy': 0xD1},
    'cpx': {'imm': 0xE0, 'zp': 0xE4, 'abs': 0xEC},
    'cpy': {'imm': 0xC0, 'zp': 0xC4, 'abs': 0xCC},
    'dec': {'zp': 0xC6, 'zpx': 0xD6, 'abs': 0xCE, 'absx': 0xDE},
    'dex': {'imp': 0xCA}, 'dey': {'imp': 0x88},
    'eor': {'imm': 0x49, 'zp': 0x45, 'zpx': 0x55, 'abs': 0x4D, 'absx': 0x5D, 'absy': 0x59, 'indx': 0x41, 'indy': 0x51},
    'inc': {'zp': 0xE6, 'zpx': 0xF6, 'abs': 0xEE, 'absx': 0xFE},
    'inx': {'imp': 0xE8}, 'iny': {'imp': 0xC8},
    'jmp': {'abs': 0x4C, 'ind': 0x6C},
    'jsr': {'abs': 0x20},
    'lda': {'imm': 0xA9, 'zp': 0xA5, 'zpx': 0xB5, 'abs': 0xAD, 'absx': 0xBD, 'absy': 0xB9, 'indx': 0xA1, 'indy': 0xB1},
    'ldx': {'imm': 0xA2, 'zp': 0xA6, 'zpy': 0xB6, 'abs': 0xAE, 'absy': 0xBE},
    'ldy': {'imm': 0xA0, 'zp': 0xA4, 'zpx': 0xB4, 'abs': 0xAC, 'absx': 0xBC},
    'lsr': {'acc': 0x4A, 'zp': 0x46, 'zpx': 0x56, 'abs': 0x4E, 'absx': 0x5E},
    'nop': {'imp': 0xEA},
    'ora': {'imm': 0x09, 'zp': 0x05, 'zpx': 0x15, 'abs': 0x0D, 'absx': 0x1D, 'absy': 0x19, 'indx': 0x01, 'indy': 0x11},
    'pha': {'imp': 0x48}, 'php': {'imp': 0x08}, 'pla': {'imp': 0x68}, 'plp': {'imp': 0x28},
    'rol': {'acc': 0x2A, 'zp': 0x26, 'zpx': 0x36, 'abs': 0x2E, 'absx': 0x3E},
    'ror': {'acc': 0x6A, 'zp': 0x66, 'zpx': 0x76, 'abs': 0x6E, 'absx': 0x7E},
    'rti': {'imp': 0x40}, 'rts': {'imp': 0x60},
    'sbc': {'imm': 0xE9, 'zp': 0xE5, 'zpx': 0xF5, 'abs': 0xED, 'absx': 0xFD, 'absy': 0xF9, 'indx': 0xE1, 'indy': 0xF1},
    'sec': {'imp': 0x38}, 'sed': {'imp': 0xF8}, 'sei': {'imp': 0x78},
    'sta': {'zp': 0x85, 'zpx': 0x95, 'abs': 0x8D, 'absx': 0x9D, 'absy': 0x99, 'indx': 0x81, 'indy': 0x91},
    'stx': {'zp': 0x86, 'zpy': 0x96, 'abs': 0x8E},
    'sty': {'zp': 0x84, 'zpx': 0x94, 'abs': 0x8C},
    'tax': {'imp': 0xAA}, 'tay': {'imp': 0xA8}, 'tsx': {'imp': 0xBA}, 'txa': {'imp': 0x8A}, 'txs': {'imp': 0x9A}, 'tya': {'imp': 0x98},
}
LONG = {'jeq': 'bne', 'jne': 'beq', 'jcc': 'bcs', 'jcs': 'bcc', 'jpl': 'bmi', 'jmi': 'bpl'}   # long branches
SIZE = {'imp': 1, 'acc': 1, 'imm': 2, 'zp': 2, 'zpx': 2, 'zpy': 2, 'abs': 3, 'absx': 3, 'absy': 3, 'ind': 3, 'indx': 2, 'indy': 2, 'rel': 2}
# opcode -> (mnemonic, mode), for the test emulator
DECODE = {code: (m, mode) for m, modes in OPS.items() for mode, code in modes.items()}


class AsmError(Exception):
    pass


def _eval(expr, syms, strict):
    e = expr.strip()
    if e.startswith('<'):
        return _eval(e[1:], syms, strict) & 0xFF
    if e.startswith('>'):
        return (_eval(e[1:], syms, strict) >> 8) & 0xFF

    def num(m):
        t = m.group(0)
        if t.startswith('$'):
            return str(int(t[1:], 16))
        if t.startswith('%'):
            return str(int(t[1:], 2))
        if re.match(r'^\d', t):
            return t
        if t in syms:
            return str(syms[t])
        if strict:
            raise AsmError('unknown name ' + t)
        return '0'
    py = re.sub(r'\$[0-9A-Fa-f]+|%[01]+|[A-Za-z_][A-Za-z_0-9]*|\d+', num, e)
    py = py.replace('/', '//')
    return int(eval(py, {'__builtins__': {}}, {}))


def _known(expr, syms):
    names = re.findall(r'(?<![$%\w])[A-Za-z_][A-Za-z_0-9]*', expr)
    return all(n in syms for n in names)


def _split_args(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch == '(':
            depth += 1
        elif ch == ')':
            depth -= 1
        if ch == ',' and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    if cur.strip():
        out.append(cur)
    return [a.strip() for a in out]


def _mode(mn, op, syms, sizes, idx):
    """Return (mode, expr). The zp/abs choice made in pass 1 is kept in pass 2 via sizes[idx]."""
    modes = OPS[mn]
    o = op.strip()
    if not o or o.lower() == 'a':
        return ('acc' if 'acc' in modes else 'imp'), None
    if 'rel' in modes:
        return 'rel', o
    if o.startswith('#'):
        return 'imm', o[1:]
    m = re.match(r'^\((.*),\s*[xX]\)$', o)
    if m:
        return 'indx', m.group(1)
    m = re.match(r'^\((.*)\),\s*[yY]$', o)
    if m:
        return 'indy', m.group(1)
    m = re.match(r'^\((.*)\)$', o)
    if m and mn == 'jmp':
        return 'ind', m.group(1)
    m = re.match(r'^(.*),\s*([xXyY])$', o)
    reg = ''
    if m:
        o, reg = m.group(1).strip(), m.group(2).lower()
    zpm, absm = ('zp' + reg, 'abs' + reg)
    if idx in sizes:
        return sizes[idx], o
    small = _known(o, syms) and 0 <= _eval(o, syms, False) < 256
    mode = zpm if (small and zpm in modes) else absm
    if mode not in modes:
        raise AsmError(f'{mn} has no mode for {op}')
    sizes[idx] = mode
    return mode, o


def assemble(src):
    lines = []
    for raw in src.split('\n'):
        line = raw.split(';', 1)[0].rstrip()
        if line.strip():
            lines.append(line)
    syms, sizes = {}, {}
    out = {}
    for pas in (1, 2):
        pc = 0
        for idx, line in enumerate(lines):
            s = line.strip()
            m = re.match(r'^([A-Za-z_][A-Za-z_0-9]*)\s*=\s*(.+)$', s)
            if m:
                syms[m.group(1)] = _eval(m.group(2), syms, pas == 2)
                continue
            while True:
                m = re.match(r'^([A-Za-z_][A-Za-z_0-9]*):\s*(.*)$', s)
                if not m:
                    break
                if pas == 1 and m.group(1) in syms:
                    raise AsmError('label twice: ' + m.group(1))
                syms[m.group(1)] = pc
                s = m.group(2).strip()
            if not s:
                continue
            parts = s.split(None, 1)
            word, rest = parts[0].lower(), (parts[1] if len(parts) > 1 else '')
            try:
                if word == '.org':
                    pc = _eval(rest, syms, True)
                elif word == '.byte':
                    for a in _split_args(rest):
                        if pas == 2:
                            out[pc] = _eval(a, syms, True) & 0xFF
                        pc += 1
                elif word == '.word':
                    for a in _split_args(rest):
                        if pas == 2:
                            v = _eval(a, syms, True)
                            out[pc], out[pc + 1] = v & 0xFF, (v >> 8) & 0xFF
                        pc += 2
                elif word == '.res':
                    pc += _eval(rest, syms, True)
                elif word in LONG:
                    # a long branch: the opposite short branch over a jmp
                    if pas == 2:
                        out[pc] = OPS[LONG[word]]['rel']
                        out[pc + 1] = 3
                        out[pc + 2] = 0x4C
                        v = _eval(rest, syms, True)
                        out[pc + 3], out[pc + 4] = v & 0xFF, (v >> 8) & 0xFF
                    pc += 5
                elif word in OPS:
                    mode, expr = _mode(word, rest, syms, sizes, idx)
                    n = SIZE[mode]
                    if pas == 2:
                        out[pc] = OPS[word][mode]
                        if mode == 'rel':
                            d = _eval(expr, syms, True) - (pc + 2)
                            if not -128 <= d <= 127:
                                raise AsmError(f'branch too far ({d})')
                            out[pc + 1] = d & 0xFF
                        elif n == 2:
                            v = _eval(expr, syms, True)
                            if not -128 <= v < 256:
                                raise AsmError(f'value {v} does not fit a byte')
                            out[pc + 1] = v & 0xFF
                        elif n == 3:
                            v = _eval(expr, syms, True)
                            out[pc + 1], out[pc + 2] = v & 0xFF, (v >> 8) & 0xFF
                    pc += n
                else:
                    raise AsmError('unknown word ' + word)
            except AsmError as e:
                raise AsmError(f'line "{line.strip()}": {e}')
    return out, syms
