"""Plays robot.nes in the little emulator: title, a fight with shooting, the Colossus wave, game over.
Saves screenshots to the folder given (default: shots/) and checks the game does what it should."""
import os
import sys
from game import build
from nesemu import NES

A, B, SELECT, START, UP, DOWN, LEFT, RIGHT = 0x80, 0x40, 0x20, 0x10, 0x08, 0x04, 0x02, 0x01

out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), 'shots')
os.makedirs(out, exist_ok=True)
path, syms, top = build()
nes = NES(open(path, 'rb').read())
W = syms['wait']
worst_game = worst_nmi = 0


def run(n, pad=0):
    global worst_game, worst_nmi
    for i in range(n):
        nes.pad = pad(i) if callable(pad) else pad
        g, m, w = nes.frame(W)
        worst_game, worst_nmi = max(worst_game, g), max(worst_nmi, m)


ram = nes.ram
score = lambda: int(''.join(str(ram[syms['score'] + i]) for i in range(5)))
robots = lambda: sum(ram[0x310 + i] for i in range(8))

run(30)
assert ram[syms['state']] == 0, 'title expected'
nes.png(os.path.join(out, '1_title.png'))

run(1, START)
run(5)
assert ram[syms['state']] == 1, 'the game should start with Start'
assert ram[syms['wave']] == 1 and ram[syms['lives']] == 3 and ram[syms['basehp']] == 5
run(60)
nes.png(os.path.join(out, '2_wave1_banner.png'))

# play: walk left and right under the robots and keep firing
def play(i):
    side = RIGHT if (i // 70) % 2 == 0 else LEFT
    return A | side

run(900, play)
print('after 1000 frames: score', score(), 'wave', ram[syms['wave']], 'lives', ram[syms['lives']], 'base', ram[syms['basehp']], 'robots', robots())
assert score() > 0, 'shooting robots should score'
nes.png(os.path.join(out, '3_fight.png'))

# jump to the Colossus: wave 4 done → wave 5
if ram[syms['state']] != 1:
    run(100); run(1, START); run(5)
ram[syms['wave']] = 4
ram[syms['wavebcd'] + 1] = 4
ram[syms['tospawn']] = 0
for i in range(8):
    ram[0x310 + i] = 0
ram[syms['lives']] = 3
ram[syms['basehp']] = 5
run(2)
assert ram[syms['bosson']] == 1 and ram[syms['wave']] == 5, 'the Colossus should come on wave 5'
run(200, play)
nes.png(os.path.join(out, '4_colossus.png'))
hp0 = ram[syms['bosshp']]
run(600, play)
print('Colossus hp', hp0, '->', ram[syms['bosshp']], 'on' if ram[syms['bosson']] else 'beaten', 'score', score())

# game over: no lives left, then Start begins again
ram[syms['lives']] = 1
ram[syms['invuln']] = 0
for i in range(200):
    if ram[syms['state']] != 1:
        break
    # stand still in the middle so a shot or a robot finds the soldier
    ram[syms['invuln']] = 0
    ram[syms['lives']] = 1
    ram[syms['basehp']] = 1
    run(1)
run(10)
assert ram[syms['state']] == 2, 'game over expected'
nes.png(os.path.join(out, '5_game_over.png'))
run(100)
run(1, START)
run(3)
assert ram[syms['state']] == 1 and ram[syms['wave']] == 1 and score() == 0, 'Start should begin a new game'
print(f'ok. Code {top - 0xC000 + 1} bytes. Worst frame: game {worst_game} instructions, NMI {worst_nmi} instructions')
