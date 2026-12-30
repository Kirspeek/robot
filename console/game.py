"""«Робот против людей» for the NES (Денди): a small one-screen version of the browser game for the retro game stick.

The base is at the bottom of the screen, robots come down in waves, every 5th wave the Colossus comes. The D-pad moves the soldier,
A or B fires, Start starts. Run `python3 game.py` to build robot.nes (mapper 0, 16 KB code, 8 KB graphics).
"""
import os
from asm6502 import assemble

HERE = os.path.dirname(os.path.abspath(__file__))

# ---------------------------------------------------------------- graphics
# a tile is 8 rows of 8 characters: '.' colour 0 (background / see-through), '1' '2' '3' the palette's colours
def tile(rows):
    lo, hi = [], []
    for r in rows:
        a = b = 0
        for ch in r:
            v = '.123'.index(ch)
            a = (a << 1) | (v & 1)
            b = (b << 1) | (v >> 1)
        lo.append(a)
        hi.append(b)
    return bytes(lo + hi)


def split16(rows):
    """A 16×16 picture as four tiles: top-left, top-right, bottom-left, bottom-right."""
    q = lambda r0, c0: [rows[r][c0:c0 + 8] for r in range(r0, r0 + 8)]
    return [q(0, 0), q(0, 8), q(8, 0), q(8, 8)]


FONT = {
    '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
    '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
    '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
    '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
    '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
    '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
    '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
    '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
    '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
    '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
    'А': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'Б': ['#####', '#....', '#....', '####.', '#...#', '#...#', '####.'],
    'В': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
    'Г': ['#####', '#....', '#....', '#....', '#....', '#....', '#....'],
    'Д': ['.###.', '.#.#.', '.#.#.', '.#.#.', '.#.#.', '#####', '#...#'],
    'Е': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'Ж': ['#.#.#', '#.#.#', '.###.', '..#..', '.###.', '#.#.#', '#.#.#'],
    'З': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
    'И': ['#...#', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'],
    'Й': ['.#.#.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '#...#'],
    'К': ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
    'Л': ['..###', '.#..#', '.#..#', '.#..#', '.#..#', '#...#', '#...#'],
    'М': ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
    'Н': ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'О': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'П': ['#####', '#...#', '#...#', '#...#', '#...#', '#...#', '#...#'],
    'Р': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'С': ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
    'Т': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
    'У': ['#...#', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
    'Х': ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    'Ц': ['#..#.', '#..#.', '#..#.', '#..#.', '#..#.', '#####', '....#'],
    'Ч': ['#...#', '#...#', '#...#', '.####', '....#', '....#', '....#'],
    'Щ': ['#.#.#', '#.#.#', '#.#.#', '#.#.#', '#.#.#', '#####', '....#'],
    'Ь': ['#....', '#....', '#....', '####.', '#...#', '#...#', '####.'],
    'Я': ['.####', '#...#', '#...#', '.####', '..#.#', '.#..#', '#...#'],
    'Ю': ['#..#.', '#.#.#', '#.#.#', '###.#', '#.#.#', '#.#.#', '#..#.'],
    '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
    '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
    ':': ['.....', '..#..', '.....', '.....', '.....', '..#..', '.....'],
}
CHARS = list(FONT)


def glyph(ch, fg, bg):
    rows = []
    for r in FONT[ch]:
        rows.append(bg + ''.join(fg if c == '#' else bg for c in r) + bg + bg)
    rows.append(bg * 8)
    return rows


# background tiles (pattern table 0)
BG = {}
bg_tiles = []
def bg_add(name, rows):
    BG[name] = len(bg_tiles)
    bg_tiles.append(rows)

bg_add('blank', ['........'] * 8)
bg_add('speck', ['........', '........', '.....1..', '........', '........', '.1......', '........', '........'])
bg_add('tree', ['...2....', '..222...', '..222...', '.22222..', '.22222..', '2222222.', '...3....', '...3....'])
bg_add('bar', ['33333333'] * 8)
bg_add('heart', ['33333333', '31133113', '11111111', '11111111', '31111113', '33111133', '33311333', '33333333'])
bg_add('block', ['33333333', '32222223', '32222223', '32222223', '32222223', '32222223', '32222223', '33333333'])
bg_add('brick', ['11111113', '11111113', '11111113', '33333333', '11131111', '11131111', '11131111', '33333333'])
bg_add('bricktop', ['22222222', '21212121', '11111113', '33333333', '11131111', '11131111', '11131111', '33333333'])
bg_add('wire', ['........', '3...3...', '.3.3.3.3', '..3...3.', '.3.3.3.3', '3...3...', '........', '........'])
bg_add('gate', ['33333333', '32222223', '32333323', '32333323', '32333323', '32333323', '32333323', '33333333'])
bg_add('roof', ['....3333', '..332222', '.3222222', '32222222', '33333333', '31111113', '31331313', '31331313'])
bg_add('roofr', ['3333....', '22223 3.'.replace(' ', '3'), '2222223.', '22222223', '33333333', '31111113', '31313313', '31313313'])
FIELD_FONT = len(bg_tiles)
for ch in CHARS:
    bg_add('f' + ch, glyph(ch, '3', '.'))
HUD_FONT = len(bg_tiles)
for ch in CHARS:
    bg_add('h' + ch, glyph(ch, '2', '3'))
assert len(bg_tiles) <= 256

# sprite tiles (pattern table 1)
SP = {}
sp_tiles = []
def sp_add16(name, rows):
    assert len(rows) == 16 and all(len(r) == 16 for r in rows), name
    SP[name] = len(sp_tiles)
    sp_tiles.extend(split16(rows))

def sp_add8(name, rows):
    SP[name] = len(sp_tiles)
    sp_tiles.append(rows)

# the soldier, seen from behind, rifle up: olive (1), skin (2), black (3)
sp_add16('player', [
    '..........3.....',
    '..........3.....',
    '.....1111.3.....',
    '....111111311...',
    '....111111311...',
    '....312213311...',
    '.....2222.3.....',
    '...1111111311...',
    '..11111113321...',
    '..1.1111133.1...',
    '..2.1111113.2...',
    '....1111111.....',
    '....111.111.....',
    '....11...11.....',
    '....33...33.....',
    '...333...333....',
])
# a robot walking down: grey body (1), red eyes and lamp (2), black (3); two steps
ROBOT_TOP = [
    '.......22.......',
    '.......33.......',
    '...3333333333...',
    '...3111111113...',
    '...3122112213...',
    '...3111111113...',
    '...3133333313...',
    '...3333333333...',
    '.33311111111333.',
    '3113111111113113',
    '3113133333313113',
    '3113111111113113',
    '.33.31111113.33.',
]
sp_add16('robotA', ROBOT_TOP + ['....331..133....', '....33....33....', '...333....333...'])
sp_add16('robotB', ROBOT_TOP + ['....331..133....', '...333....33....', '..........333...'])
sp_add8('bullet', ['...11...', '...11...', '...11...', '...33...', '........', '........', '........', '........'])
sp_add8('ebullet', ['........', '..2222..', '.222222.', '.222122.', '.222222.', '..2222..', '........', '........'])
sp_add16('boom', [
    '.......3........',
    '...3...3...3....',
    '....3..1..3.....',
    '.....31113......',
    '..3.1122211.3...',
    '...112222211....',
    '...12222222133..',
    '3311222322221...',
    '...12222222213..',
    '...112222211....',
    '..3.1122211..3..',
    '.....11111......',
    '....3..1..3.....',
    '...3...3...3....',
    '.......3........',
    '................',
])
# the Colossus: the robot twice as big, with a crown of spikes
big = [''.join(c * 2 for c in r) for r in ROBOT_TOP + ['....331..133....', '....33....33....', '...333....333...']]
big = [r for r in big for _ in (0, 1)]
big[0] = '....3...3...3...3...3...3...3...'[:32]
big[1] = '...33..333.3223.333..33.........'[:32].ljust(32, '.')
SP['boss'] = len(sp_tiles)
for qr in (0, 16):
    for qc in (0, 16):
        sp_tiles.extend(split16([big[r][qc:qc + 16] for r in range(qr, qr + 16)]))
assert len(sp_tiles) <= 256

def chr_bank():
    out = bytearray()
    for t in bg_tiles + [['........'] * 8] * (256 - len(bg_tiles)):
        out += tile(t)
    for t in sp_tiles + [['........'] * 8] * (256 - len(sp_tiles)):
        out += tile(t)
    return bytes(out)

# ---------------------------------------------------------------- text
def ftext(s):
    return [BG['blank'] if c == ' ' else FIELD_FONT + CHARS.index(c) for c in s]

def htext(s):
    return [BG['bar'] if c == ' ' else HUD_FONT + CHARS.index(c) for c in s]

def center(s, w):
    pad = (w - len(s)) // 2
    return (' ' * pad + s).ljust(w)

def strings(items):
    """[(row, col, tiles)] -> .byte lines: hi, lo, length, tiles...; 0 ends the list."""
    out = []
    for row, col, t in items:
        a = 0x2000 + row * 32 + col
        out.append('.byte ' + ', '.join(str(x) for x in [a >> 8, a & 0xFF, len(t)] + t))
    out.append('.byte 0')
    return '\n'.join(out)

TITLE = strings([
    (6, 7, ftext('РОБОТ ПРОТИВ ЛЮДЕЙ')),
    (9, 5, ftext('ЗАЩИТИ БАЗУ ОТ РОБОТОВ')),
    (17, 10, ftext('НАЖМИ СТАРТ')),
    (20, 6, ftext('КРЕСТОВИНА - ХОДИТЬ')),
    (22, 6, ftext('КНОПКА А ИЛИ Б - ОГОНЬ')),
    (24, 6, ftext('КАЖДАЯ 5 ВОЛНА - КОЛОСС')),
])
HUD = strings([
    (1, 1, htext('ОЧКИ')),
    (1, 20, htext('ВОЛНА')),
    (2, 1, htext('ЖИЗНИ')),
    (2, 20, htext('БАЗА')),
])
# a banner is two rows of 16 tiles in the middle of the field; the wave's two digits go at WAVE_POS
W_TXT = center('ВОЛНА 00', 16)
WAVE_POS = W_TXT.index('00')
def bytes16(s):
    return '.byte ' + ', '.join(str(x) for x in ftext(center(s, 16)))
MSGS = '\n'.join([
    'msg_wave:', bytes16('ВОЛНА 00'), bytes16(''),
    'msg_boss:', bytes16('ВОЛНА 00'), bytes16('ИДЕТ КОЛОСС!'),
    'msg_over:', bytes16('ИГРА ОКОНЧЕНА'), bytes16('НАЖМИ СТАРТ'),
])

PALETTE = [
    0x30, 0x31, 0x1A, 0x0F,   # snow field: white, pale blue specks, green, black
    0x30, 0x17, 0x27, 0x0F,   # base: brick, light brick, black
    0x30, 0x31, 0x1A, 0x0F,
    0x30, 0x16, 0x28, 0x0F,   # top bar: red hearts, yellow text, black
    0x30, 0x19, 0x27, 0x0F,   # soldier: olive, skin, black
    0x30, 0x10, 0x16, 0x0F,   # robots: grey, red, black
    0x30, 0x28, 0x16, 0x30,   # shots and blasts: yellow, red, white
    0x30, 0x13, 0x24, 0x0F,   # Colossus: purple, pink, black
]

# ---------------------------------------------------------------- code
SRC = f"""
PPUCTRL = $2000
PPUMASK = $2001
PPUSTATUS = $2002
OAMADDR = $2003
PPUSCROLL = $2005
PPUADDR = $2006
PPUDATA = $2007
OAMDMA = $4014
JOY1 = $4016
CTRL_ON = $88

T_BLANK = {BG['blank']}
T_SPECK = {BG['speck']}
T_TREE = {BG['tree']}
T_BAR = {BG['bar']}
T_HEART = {BG['heart']}
T_BLOCK = {BG['block']}
T_BRICK = {BG['brick']}
T_BRICKTOP = {BG['bricktop']}
T_WIRE = {BG['wire']}
T_GATE = {BG['gate']}
T_ROOF = {BG['roof']}
T_ROOFR = {BG['roofr']}
FDIG = {FIELD_FONT + CHARS.index('0')}
HDIG = {HUD_FONT + CHARS.index('0')}
S_PLAYER = {SP['player']}
S_ROBOTA = {SP['robotA']}
S_ROBOTB = {SP['robotB']}
S_BULLET = {SP['bullet']}
S_EBULLET = {SP['ebullet']}
S_BOOM = {SP['boom']}
S_BOSS = {SP['boss']}
WAVE_POS = {WAVE_POS}

; zero page
nmi_ready = $00
frame = $01
buttons = $02
prevbtn = $03
pressed = $04
state = $05
px = $06
py = $07
lives = $08
basehp = $09
wave = $0A
tospawn = $0B
spawnt = $0C
seed = $0D
tmp = $10
ptr = $18
score = $1A
wavebcd = $1F
invuln = $21
banner = $22
bosson = $23
bossx = $24
bossy = $25
bosshp = $26
bossdir = $27
bosshit = $28
firecd = $29
msgreq = $2A
robotstep = $2C
stept = $2D
fireprob = $2E
gotimer = $2F
bossfire = $30
moved = $31

OAM = $0200
RX = $0300
RY = $0308
RON = $0310
RHP = $0318
RDX = $0320
BX = $0328
BY = $032C
BON = $0330
EX = $0334
EY = $0338
EON = $033C
XX = $0340
XY = $0344
XT = $0348
MSG = $0360

.org $C000
reset:
  sei
  cld
  ldx #$40
  stx $4017
  ldx #$FF
  txs
  inx
  stx PPUCTRL
  stx PPUMASK
  stx $4010
vb1:
  bit PPUSTATUS
  bpl vb1
  lda #0
  tax
clr:
  sta $00,x
  sta $0100,x
  sta $0300,x
  sta $0400,x
  sta $0500,x
  sta $0600,x
  sta $0700,x
  lda #$FF
  sta $0200,x
  lda #0
  inx
  bne clr
vb2:
  bit PPUSTATUS
  bpl vb2
  lda #$0F
  sta $4015
  lda #$5A
  sta seed
  lda #$C3
  sta seed+1
  jsr load_palette
  jsr show_title

main:
wait:
  lda nmi_ready
  beq wait
  lda #0
  sta nmi_ready
  jsr read_pad
  jsr rand
  lda state
  cmp #1
  beq st_play
  cmp #2
  beq st_over
  jsr title_sprites
  lda pressed
  and #$F0          ; any button begins: joysticks differ in where their Start is
  beq main
  jsr new_game
  jmp main
st_over:
  lda gotimer
  beq go_ready
  dec gotimer
  jmp main
go_ready:
  lda pressed
  and #$F0
  beq main
  jsr new_game
  jmp main
st_play:
  jsr game_update
  lda state
  cmp #1
  bne main
  jsr draw_sprites
  jmp main

; ---------------------------------------------------------------- NMI: sprites, the top bar, banners, scroll
nmi:
  pha
  txa
  pha
  tya
  pha
  lda #0
  sta OAMADDR
  lda #$02
  sta OAMDMA
  lda msgreq
  beq nmi_hud
  jsr write_msg
  jmp nmi_ppu_done
nmi_hud:
  lda state
  beq nmi_ppu_done
  jsr draw_hud
nmi_ppu_done:
  lda #CTRL_ON
  sta PPUCTRL
  lda #0
  sta PPUSCROLL
  sta PPUSCROLL
  lda #1
  sta nmi_ready
  inc frame
  pla
  tay
  pla
  tax
  pla
irq:
  rti

draw_hud:
  lda PPUSTATUS
  lda #$20
  sta PPUADDR
  lda #$26
  sta PPUADDR
  ldx #0
dh1:
  lda score,x
  clc
  adc #HDIG
  sta PPUDATA
  inx
  cpx #5
  bne dh1
  lda #$20
  sta PPUADDR
  lda #$3A
  sta PPUADDR
  lda wavebcd
  clc
  adc #HDIG
  sta PPUDATA
  lda wavebcd+1
  clc
  adc #HDIG
  sta PPUDATA
  lda #$20
  sta PPUADDR
  lda #$47
  sta PPUADDR
  ldx #0
dh2:
  lda #T_BAR
  cpx lives
  bcs dh2p
  lda #T_HEART
dh2p:
  sta PPUDATA
  inx
  cpx #3
  bne dh2
  lda #$20
  sta PPUADDR
  lda #$59
  sta PPUADDR
  ldx #0
dh3:
  lda #T_BAR
  cpx basehp
  bcs dh3p
  lda #T_BLOCK
dh3p:
  sta PPUDATA
  inx
  cpx #5
  bne dh3
  rts

; the banner: MSG holds two rows of 16 tiles for rows 12 and 14; msgreq 1 writes them, 2 clears them
write_msg:
  lda PPUSTATUS
  lda #$21
  sta PPUADDR
  lda #$88
  sta PPUADDR
  ldx #0
wm1:
  lda MSG,x
  ldy msgreq
  cpy #2
  bne wm1a
  lda #T_BLANK
wm1a:
  sta PPUDATA
  inx
  cpx #16
  bne wm1
  lda #$21
  sta PPUADDR
  lda #$C8
  sta PPUADDR
wm2:
  lda MSG,x
  ldy msgreq
  cpy #2
  bne wm2a
  lda #T_BLANK
wm2a:
  sta PPUDATA
  inx
  cpx #32
  bne wm2
  lda #0
  sta msgreq
  rts

; ---------------------------------------------------------------- helpers
read_pad:
  lda buttons
  sta prevbtn
  lda #1
  sta JOY1
  lda #0
  sta JOY1
  ldx #8
rp1:
  lda JOY1
  and #$03
  cmp #$01
  rol buttons
  dex
  bne rp1
  lda prevbtn
  eor #$FF
  and buttons
  sta pressed
  rts

rand:
  ldx #8
  lda seed
rn1:
  asl a
  rol seed+1
  bcc rn2
  eor #$39
rn2:
  dex
  bne rn1
  sta seed
  rts

load_palette:
  lda PPUSTATUS
  lda #$3F
  sta PPUADDR
  lda #$00
  sta PPUADDR
  ldx #0
lp1:
  lda palette,x
  sta PPUDATA
  inx
  cpx #32
  bne lp1
  rts

ppu_off:
  lda #0
  sta PPUCTRL
  sta PPUMASK
  rts

ppu_on:
  bit PPUSTATUS
pon1:
  bit PPUSTATUS
  bpl pon1
  lda #0
  sta PPUSCROLL
  sta PPUSCROLL
  lda #CTRL_ON
  sta PPUCTRL
  lda #%00011110
  sta PPUMASK
  rts

; write the strings at ptr: hi, lo, length, tiles ...; ends with 0
put_strings:
  ldy #0
ps1:
  lda (ptr),y
  beq ps_done
  sta PPUADDR
  iny
  lda (ptr),y
  sta PPUADDR
  iny
  lda (ptr),y
  tax
  iny
ps2:
  lda (ptr),y
  sta PPUDATA
  iny
  dex
  bne ps2
  tya
  clc
  adc ptr
  sta ptr
  lda ptr+1
  adc #0
  sta ptr+1
  ldy #0
  jmp ps1
ps_done:
  rts

; the snowy field with specks and fir trees, the dark bar on top, the wire, the wall and the headquarters at the bottom
build_field:
  lda PPUSTATUS
  lda #$20
  sta PPUADDR
  lda #$00
  sta PPUADDR
  ldy #0
bf_row:
  ldx #0
bf_col:
  lda #T_BAR
  cpy #4
  bcc bf_put
  cpy #26
  beq bf_wire
  bcs bf_wall
  cpy #11
  bcc bf_rnd
  cpy #16
  bcc bf_blank
bf_rnd:
  txa
  pha
  jsr rand
  sta tmp
  pla
  tax
  lda tmp
  and #$3F
  cmp #2
  bcc bf_tree
  cmp #9
  bcc bf_speck
bf_blank:
  lda #T_BLANK
  jmp bf_put
bf_tree:
  lda #T_TREE
  jmp bf_put
bf_speck:
  lda #T_SPECK
  jmp bf_put
bf_wire:
  lda #T_WIRE
  jmp bf_put
bf_wall:
  cpx #13
  bcc bf_brick
  cpx #19
  bcs bf_brick
  cpy #27
  bne bf_gate
  lda #T_ROOF
  cpx #16
  bcc bf_put
  lda #T_ROOFR
  jmp bf_put
bf_gate:
  lda #T_GATE
  jmp bf_put
bf_brick:
  lda #T_BRICK
  cpy #27
  bne bf_put
  lda #T_BRICKTOP
bf_put:
  sta PPUDATA
  inx
  cpx #32
  bne bf_col
  iny
  cpy #30
  bne bf_row
  ; attributes: the top bar palette 3, the field 0, the base 1
  ldx #0
bf_at:
  lda #$FF
  cpx #8
  bcc bf_atp
  lda #$00
  cpx #48
  bcc bf_atp
  lda #$50
  cpx #56
  bcc bf_atp
  lda #$55
bf_atp:
  sta PPUDATA
  inx
  cpx #64
  bne bf_at
  rts

show_title:
  jsr ppu_off
  lda #0
  sta state
  jsr build_field
  lda #<title_txt
  sta ptr
  lda #>title_txt
  sta ptr+1
  jsr put_strings
  jsr hide_sprites
  jsr ppu_on
  rts

title_sprites:
  ldx #0
  lda #104
  sta tmp
  lda #96
  sta tmp+1
  lda frame
  and #16
  beq ts1
  lda #S_ROBOTB
  jmp ts2
ts1:
  lda #S_ROBOTA
ts2:
  sta tmp+2
  lda #1
  sta tmp+3
  jsr draw16
  lda #136
  sta tmp
  lda #S_PLAYER
  sta tmp+2
  lda #0
  sta tmp+3
  jsr draw16
  jsr hide_rest
  rts

hide_sprites:
  ldx #0
hide_rest:
  lda #$FF
hr1:
  sta OAM,x
  inx
  inx
  inx
  inx
  bne hr1
  rts

; ---------------------------------------------------------------- a new game and the waves
new_game:
  jsr ppu_off
  jsr build_field
  lda #<hud_txt
  sta ptr
  lda #>hud_txt
  sta ptr+1
  jsr put_strings
  lda #120
  sta px
  lda #184
  sta py
  lda #3
  sta lives
  lda #5
  sta basehp
  lda #0
  sta wave
  sta wavebcd
  sta wavebcd+1
  sta bosson
  sta invuln
  sta banner
  sta msgreq
  sta firecd
  ldx #4
ng1:
  sta score,x
  dex
  bpl ng1
  ldx #7
ng2:
  sta RON,x
  dex
  bpl ng2
  ldx #3
ng3:
  sta BON,x
  sta EON,x
  sta XT,x
  dex
  bpl ng3
  jsr hide_sprites
  lda #1
  sta state
  jsr next_wave
  jsr ppu_on
  rts

next_wave:
  inc wave
  inc wavebcd+1
  lda wavebcd+1
  cmp #10
  bne nw1
  lda #0
  sta wavebcd+1
  inc wavebcd
nw1:
  ldx wave
  cpx #16
  bcc nw2
  ldx #15
nw2:
  lda steptab,x
  sta robotstep
  lda firetab,x
  sta fireprob
  ; robots in this wave: 3 + 2 per wave, at most 40
  lda wave
  asl a
  clc
  adc #3
  cmp #40
  bcc nw3
  lda #40
nw3:
  sta tospawn
  lda #90
  sta spawnt
  ; every 5th wave: the Colossus and fewer robots
  lda wave
nw5:
  cmp #5
  bcc nw6
  sec
  sbc #5
  jmp nw5
nw6:
  cmp #0
  bne nw_normal
  lda #1
  sta bosson
  lda #112
  sta bossx
  lda #8
  sta bossy
  lda #1
  sta bossdir
  lda wave
  asl a
  clc
  adc #24
  sta bosshp
  lda wave
  sta tospawn
  lda #<msg_boss
  sta ptr
  lda #>msg_boss
  sta ptr+1
  jmp nw_msg
nw_normal:
  lda #<msg_wave
  sta ptr
  lda #>msg_wave
  sta ptr+1
nw_msg:
  jsr set_msg
  lda wavebcd
  clc
  adc #FDIG
  sta MSG+WAVE_POS
  lda wavebcd+1
  clc
  adc #FDIG
  sta MSG+WAVE_POS+1
  lda #150
  sta banner
  rts

set_msg:
  ldy #0
sm1:
  lda (ptr),y
  sta MSG,y
  iny
  cpy #32
  bne sm1
  lda #1
  sta msgreq
  rts

game_over:
  lda #2
  sta state
  lda #<msg_over
  sta ptr
  lda #>msg_over
  sta ptr+1
  jsr set_msg
  lda #90
  sta gotimer
  jsr hide_sprites
  jsr snd_boom
  rts

; ---------------------------------------------------------------- one frame of play
game_update:
  lda banner
  beq gu1
  dec banner
  bne gu1
  lda #2
  sta msgreq
gu1:
  jsr move_player
  jsr fire
  jsr update_bullets
  jsr spawn_robots
  jsr update_robots
  lda state
  cmp #1
  bne gu_end
  jsr update_boss
  jsr update_ebullets
  lda state
  cmp #1
  bne gu_end
  jsr update_expl
  jsr check_wave_end
gu_end:
  rts

move_player:
  lda invuln
  beq mp0
  dec invuln
mp0:
  lda buttons
  and #$02
  beq mp1
  lda px
  cmp #10
  bcc mp1
  dec px
  dec px
mp1:
  lda buttons
  and #$01
  beq mp2
  lda px
  cmp #230
  bcs mp2
  inc px
  inc px
mp2:
  lda buttons
  and #$08
  beq mp3
  lda py
  cmp #122
  bcc mp3
  dec py
  dec py
mp3:
  lda buttons
  and #$04
  beq mp4
  lda py
  cmp #188
  bcs mp4
  inc py
  inc py
mp4:
  rts

fire:
  lda firecd
  beq fi1
  dec firecd
  rts
fi1:
  lda buttons
  and #$C0
  beq fi_done
  ldx #0
fi2:
  lda BON,x
  beq fi3
  inx
  cpx #4
  bne fi2
  rts
fi3:
  lda #1
  sta BON,x
  lda px
  clc
  adc #6
  sta BX,x
  lda py
  sec
  sbc #6
  sta BY,x
  lda #9
  sta firecd
  jsr snd_shot
fi_done:
  rts

update_bullets:
  ldx #0
ub1:
  lda BON,x
  jeq ub_next
  lda BY,x
  sec
  sbc #4
  sta BY,x
  cmp #28
  bcs ub2
  lda #0
  sta BON,x
  jmp ub_next
ub2:
  ; the robots
  ldy #0
ub3:
  lda RON,y
  beq ub4
  lda BX,x
  clc
  adc #4
  sec
  sbc RX,y
  cmp #16
  bcs ub4
  lda BY,x
  clc
  adc #2
  sec
  sbc RY,y
  cmp #16
  bcs ub4
  lda #0
  sta BON,x
  lda RHP,y
  sec
  sbc #1
  sta RHP,y
  bne ub_next
  lda #0
  sta RON,y
  lda RX,y
  sta tmp+4
  lda RY,y
  sta tmp+5
  jsr add_boom
  lda #1
  jsr add_points
  jsr snd_boom
  jmp ub_next
ub4:
  iny
  cpy #8
  bne ub3
  ; the Colossus
  lda bosson
  beq ub_next
  lda BX,x
  clc
  adc #4
  sec
  sbc bossx
  cmp #32
  bcs ub_next
  lda BY,x
  sec
  sbc bossy
  cmp #32
  bcs ub_next
  lda #0
  sta BON,x
  lda #8
  sta bosshit
  dec bosshp
  bne ub_next
  lda #0
  sta bosson
  lda bossx
  sta tmp+4
  lda bossy
  sta tmp+5
  jsr add_boom
  lda tmp+4
  clc
  adc #16
  sta tmp+4
  jsr add_boom
  lda tmp+5
  clc
  adc #16
  sta tmp+5
  jsr add_boom
  lda #50
  jsr add_points
  jsr snd_boom
ub_next:
  inx
  cpx #4
  beq ub_end
  jmp ub1
ub_end:
  rts

spawn_robots:
  lda tospawn
  beq sr_done
  dec spawnt
  bne sr_done
  ldx #0
sr1:
  lda RON,x
  beq sr2
  inx
  cpx #8
  bne sr1
  lda #8
  sta spawnt
  rts
sr2:
  lda #1
  sta RON,x
  jsr rand_x
  sta RX,x
  lda #28
  sta RY,x
  lda wave
  lsr a
  lsr a
  clc
  adc #1
  cmp #4
  bcc sr3
  lda #4
sr3:
  sta RHP,x
  jsr rand_keep
  and #1
  sta RDX,x
  dec tospawn
  ; the next one sooner in later waves
  lda wave
  asl a
  asl a
  sta tmp
  lda #70
  sec
  sbc tmp
  bcc sr4
  cmp #20
  bcs sr5
sr4:
  lda #20
sr5:
  sta spawnt
sr_done:
  rts

; random x for a 16-pixel thing: 16..223, keeps X
rand_x:
  jsr rand_keep
  cmp #208
  bcc rx1
  sbc #96
rx1:
  clc
  adc #16
  rts

rand_keep:
  txa
  pha
  jsr rand
  sta tmp+6
  pla
  tax
  lda tmp+6
  rts

update_robots:
  lda #0
  sta moved
  inc stept
  lda stept
  cmp robotstep
  bcc ur0
  lda #0
  sta stept
  lda #1
  sta moved
ur0:
  ldx #0
ur1:
  lda RON,x
  bne ur1a
  jmp ur_next
ur1a:
  lda moved
  beq ur3
  inc RY,x
  lda RY,x
  and #3
  bne ur3
  ; drift sideways and turn at the edges
  lda RDX,x
  beq ur_left
  inc RX,x
  lda RX,x
  cmp #224
  bcc ur3
  lda #0
  sta RDX,x
  jmp ur3
ur_left:
  dec RX,x
  lda RX,x
  cmp #12
  bcs ur3
  lda #1
  sta RDX,x
ur3:
  ; at the wire: the base is hit
  lda RY,x
  cmp #194
  bcc ur4
  lda #0
  sta RON,x
  lda RX,x
  sta tmp+4
  lda RY,x
  sta tmp+5
  jsr add_boom
  jsr snd_boom
  dec basehp
  bne ur_next
  jsr game_over
  rts
ur4:
  ; touching the soldier
  lda invuln
  bne ur_next
  lda RX,x
  clc
  adc #8
  sec
  sbc px
  cmp #16
  bcs ur_next
  lda RY,x
  clc
  adc #8
  sec
  sbc py
  cmp #16
  bcs ur_next
  lda #0
  sta RON,x
  lda RX,x
  sta tmp+4
  lda RY,x
  sta tmp+5
  jsr add_boom
  jsr player_hit
  lda state
  cmp #1
  bne ur_end
ur_next:
  inx
  cpx #8
  beq ur_shoot
  jmp ur1
ur_shoot:
  ; now and then one robot shoots down
  jsr rand
  cmp fireprob
  bcs ur_end
  jsr rand
  and #7
  tax
  lda RON,x
  beq ur_end
  lda RX,x
  clc
  adc #4
  sta tmp+4
  lda RY,x
  clc
  adc #14
  sta tmp+5
  jsr add_ebullet
ur_end:
  rts

add_ebullet:
  ldy #0
ae1:
  lda EON,y
  beq ae2
  iny
  cpy #4
  bne ae1
  rts
ae2:
  lda #1
  sta EON,y
  lda tmp+4
  sta EX,y
  lda tmp+5
  sta EY,y
  rts

update_boss:
  lda bosshit
  beq ubo0
  dec bosshit
ubo0:
  lda bosson
  beq ubo_end
  lda bossdir
  beq ubo_l
  inc bossx
  lda bossx
  cmp #208
  bcc ubo2
  lda #0
  sta bossdir
  jmp ubo2
ubo_l:
  dec bossx
  lda bossx
  cmp #16
  bcs ubo2
  lda #1
  sta bossdir
ubo2:
  ; down to the middle of the field, slowly
  lda frame
  and #7
  bne ubo3
  lda bossy
  cmp #96
  bcs ubo3
  inc bossy
ubo3:
  ; two shots every 40 frames
  inc bossfire
  lda bossfire
  cmp #40
  bcc ubo_end
  lda #0
  sta bossfire
  lda bossx
  clc
  adc #4
  sta tmp+4
  lda bossy
  clc
  adc #28
  sta tmp+5
  jsr add_ebullet
  lda tmp+4
  clc
  adc #20
  sta tmp+4
  jsr add_ebullet
ubo_end:
  rts

update_ebullets:
  ldx #0
ue1:
  lda EON,x
  beq ue_next
  lda EY,x
  clc
  adc #3
  sta EY,x
  cmp #212
  bcc ue2
  lda #0
  sta EON,x
  jmp ue_next
ue2:
  lda invuln
  bne ue_next
  lda EX,x
  clc
  adc #4
  sec
  sbc px
  cmp #16
  bcs ue_next
  lda EY,x
  clc
  adc #4
  sec
  sbc py
  cmp #16
  bcs ue_next
  lda #0
  sta EON,x
  lda px
  sta tmp+4
  lda py
  sta tmp+5
  jsr add_boom
  jsr player_hit
  lda state
  cmp #1
  bne ue_end
ue_next:
  inx
  cpx #4
  bne ue1
ue_end:
  rts

player_hit:
  lda #100
  sta invuln
  jsr snd_boom
  dec lives
  bne ph1
  jsr game_over
ph1:
  rts

; a blast at tmp+4, tmp+5 (keeps X and Y)
add_boom:
  tya
  pha
  ldy #0
ab1:
  lda XT,y
  beq ab2
  iny
  cpy #4
  bne ab1
  ldy #0
ab2:
  lda #20
  sta XT,y
  lda tmp+4
  sta XX,y
  lda tmp+5
  sta XY,y
  pla
  tay
  rts

update_expl:
  ldx #3
ux1:
  lda XT,x
  beq ux2
  dec XT,x
ux2:
  dex
  bpl ux1
  rts

check_wave_end:
  lda tospawn
  bne cw_end
  lda bosson
  bne cw_end
  ldx #7
cw1:
  lda RON,x
  bne cw_end
  dex
  bpl cw1
  jsr next_wave
cw_end:
  rts

; tens of points in A; the score is five decimal digits (keeps X and Y)
add_points:
  sta tmp+7
  txa
  pha
  tya
  pha
ap1:
  ldy #3
ap2:
  lda score,y
  clc
  adc #1
  cmp #10
  bcc ap3
  lda #0
  sta score,y
  dey
  bpl ap2
  jmp ap4
ap3:
  sta score,y
ap4:
  dec tmp+7
  bne ap1
  pla
  tay
  pla
  tax
  rts

; ---------------------------------------------------------------- sprites
; a 16x16 picture: x tmp, y tmp+1, first tile tmp+2, attributes tmp+3; X is the place in OAM and moves on by 16
draw16:
  cpx #$E1
  bcs d16_done
  lda tmp+1
  sta OAM,x
  sta OAM+4,x
  clc
  adc #8
  sta OAM+8,x
  sta OAM+12,x
  lda tmp+2
  sta OAM+1,x
  clc
  adc #1
  sta OAM+5,x
  clc
  adc #1
  sta OAM+9,x
  clc
  adc #1
  sta OAM+13,x
  lda tmp+3
  sta OAM+2,x
  sta OAM+6,x
  sta OAM+10,x
  sta OAM+14,x
  lda tmp
  sta OAM+3,x
  sta OAM+11,x
  clc
  adc #8
  sta OAM+7,x
  sta OAM+15,x
  txa
  clc
  adc #16
  tax
d16_done:
  rts

; one 8x8: x tmp, y tmp+1, tile tmp+2, attributes tmp+3
draw8:
  cpx #$FC
  bcs d8_done
  lda tmp+1
  sta OAM,x
  lda tmp+2
  sta OAM+1,x
  lda tmp+3
  sta OAM+2,x
  lda tmp
  sta OAM+3,x
  inx
  inx
  inx
  inx
d8_done:
  rts

draw_sprites:
  ldx #0
  ; the soldier blinks while he cannot be hurt
  lda invuln
  beq ds_p
  lda frame
  and #4
  bne ds_boss
ds_p:
  lda px
  sta tmp
  lda py
  sta tmp+1
  lda #S_PLAYER
  sta tmp+2
  lda #0
  sta tmp+3
  jsr draw16
ds_boss:
  lda bosson
  beq ds_shots
  lda #3
  sta tmp+3
  lda bosshit
  and #2
  beq dsb1
  lda #2
  sta tmp+3
dsb1:
  lda bossx
  sta tmp
  lda bossy
  sta tmp+1
  lda #S_BOSS
  sta tmp+2
  jsr draw16
  lda bossx
  clc
  adc #16
  sta tmp
  lda #S_BOSS+4
  sta tmp+2
  jsr draw16
  lda bossx
  sta tmp
  lda bossy
  clc
  adc #16
  sta tmp+1
  lda #S_BOSS+8
  sta tmp+2
  jsr draw16
  lda bossx
  clc
  adc #16
  sta tmp
  lda #S_BOSS+12
  sta tmp+2
  jsr draw16
ds_shots:
  ldy #0
dss1:
  lda BON,y
  beq dss2
  lda BX,y
  sta tmp
  lda BY,y
  sta tmp+1
  lda #S_BULLET
  sta tmp+2
  lda #2
  sta tmp+3
  jsr draw8
dss2:
  lda EON,y
  beq dss3
  lda EX,y
  sta tmp
  lda EY,y
  sta tmp+1
  lda #S_EBULLET
  sta tmp+2
  lda #2
  sta tmp+3
  jsr draw8
dss3:
  iny
  cpy #4
  bne dss1
  ; the robots; the first one drawn changes every frame, so with too many in a row they flicker instead of vanishing
  lda frame
  and #7
  tay
  lda #8
  sta tmp+5
dsr1:
  lda RON,y
  beq dsr2
  lda RX,y
  sta tmp
  lda RY,y
  sta tmp+1
  lda #1
  sta tmp+3
  lda frame
  and #16
  beq dsr_a
  lda #S_ROBOTB
  jmp dsr_t
dsr_a:
  lda #S_ROBOTA
dsr_t:
  sta tmp+2
  jsr draw16
dsr2:
  iny
  tya
  and #7
  tay
  dec tmp+5
  bne dsr1
  ; the blasts
  ldy #0
dsx1:
  lda XT,y
  beq dsx2
  lda XX,y
  sta tmp
  lda XY,y
  sta tmp+1
  lda #S_BOOM
  sta tmp+2
  lda XT,y
  and #4
  lsr a
  lsr a
  clc
  adc #2
  sta tmp+3
  jsr draw16
dsx2:
  iny
  cpy #4
  bne dsx1
  jsr hide_rest
  rts

; ---------------------------------------------------------------- sound
snd_shot:
  lda #$82
  sta $4000
  lda #$00
  sta $4001
  lda #$60
  sta $4002
  lda #$08
  sta $4003
  rts

snd_boom:
  lda #$06
  sta $400C
  lda #$0C
  sta $400E
  lda #$08
  sta $400F
  rts

; ---------------------------------------------------------------- data
steptab:
  .byte 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 1, 1
firetab:
  .byte 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18
palette:
  .byte {', '.join(str(x) for x in PALETTE)}
title_txt:
{TITLE}
hud_txt:
{HUD}
{MSGS}

.org $FFFA
  .word nmi, reset, irq
"""


def build(path=os.path.join(HERE, 'robot.nes')):
    mem, syms = assemble(SRC)
    prg = bytearray(0x4000)
    top = 0xC000
    for a, v in mem.items():
        if not 0xC000 <= a <= 0xFFFF:
            raise ValueError(f'code outside the ROM at {a:04X}')
        prg[a - 0xC000] = v
        if a < 0xFFFA:
            top = max(top, a)
    # 32 KB of code: the same 16 KB bank in both halves ($8000 and $C000). A stock emulator that loads only one half still
    # finds the code and the reset vectors where it looks, so the game boots everywhere instead of jumping into empty memory
    header = b'NES\x1a' + bytes([2, 1, 0x01, 0x00]) + bytes(8)   # 2×16 KB code, 1×8 KB graphics, mapper 0, vertical mirroring
    rom = header + bytes(prg) + bytes(prg) + chr_bank()
    with open(path, 'wb') as f:
        f.write(rom)
    return path, syms, top


if __name__ == '__main__':
    p, syms, top = build()
    print(f'built {p}: code up to ${top:04X} ({top - 0xC000 + 1} of 16384 bytes), {len(bg_tiles)} background and {len(sp_tiles)} sprite tiles')
