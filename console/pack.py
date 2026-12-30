"""Builds the same game in several cartridge packings for Game Stick consoles (some of their emulators are picky) and one zip with all of them."""
import os, zipfile, game
HERE = os.path.dirname(os.path.abspath(__file__))
def head(prg, chr_, mapper): return b'NES\x1a' + bytes([prg, chr_, 0x01 | (mapper & 15) << 4, mapper & 0xF0]) + bytes(8)
def packs():
    p, _, _ = game.build(); rom = open(p, 'rb').read(); code, gfx = rom[16:16 + 0x4000], rom[16 + 0x8000:]
    # MMC3: the same program with the bank registers set first
    src = game.SRC
    init = "reset:\n  sei\n  ldx #$07\nmmcset:\n  stx $8000\n  lda mmctab,x\n  sta $8001\n  dex\n  bpl mmcset\n  lda #$00\n  sta $A000\n  sta $E000\n"
    assert src.count('\nreset:\n') == 1 and src.count('\n.org $FFFA') == 1
    game.SRC = src.replace('\nreset:\n', '\n' + init, 1).replace('\n.org $FFFA', '\nmmctab:\n  .byte 0, 2, 4, 5, 6, 7, 0, 1\n\n.org $FFFA', 1)
    t = os.path.join(HERE, '_mmc3.tmp'); game.build(t); m = open(t, 'rb').read()[16:16 + 0x4000]; os.remove(t); game.SRC = src
    return {'ROBOT1.nes': rom, 'ROBOT2.nes': head(1, 1, 0) + code + gfx, 'ROBOT3.nes': head(2, 4, 3) + code*2 + gfx*4, 'ROBOT4.nes': head(8, 8, 4) + m*8 + gfx*8}
def put(z, name, data):
    i = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; z.writestr(i, data)
TXT = """РОБОТ ПРОТИВ ЛЮДЕЙ для Game Stick

В папке 5 копий одной и той же игры, упакованных по-разному.
Скопируйте все пять в папку FC на карте приставки
(туда, где лежат игры Денди) и запустите каждую по очереди.

ROBOT1.nes  ROBOT2.nes  ROBOT3.nes  ROBOT4.nes  ROBOT5.zip
(ROBOT5.zip не распаковывайте, копируйте как есть)

Перед тем как вынуть карту, обязательно нажмите "Извлечь".

Крестовина - ходить, A или B - стрелять, Start - начать.
"""
if __name__ == '__main__':
    import io
    P = packs(); inner = io.BytesIO()
    with zipfile.ZipFile(inner, 'w') as z: put(z, 'ROBOT5.nes', P['ROBOT1.nes'])
    with zipfile.ZipFile(os.path.join(HERE, 'robot-gamestick.zip'), 'w') as z:
        for n, d in P.items(): put(z, n, d); print(n, len(d))
        put(z, 'ROBOT5.zip', inner.getvalue()); put(z, 'README.txt', b'\xef\xbb\xbf' + TXT.replace('\n', '\r\n').encode())
