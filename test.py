"""test.py - checks that the program can be trusted. Run it with:  python test.py"""
import math
import random

from peaks import find_peaks
from physics import invariant_mass

random.seed(2027)


def close(a, b, allowed=1e-6):
    assert abs(a - b) <= allowed, f"{a} is not {b}"


# 1. Two light particles that fly apart with 45.6 GeV each come from something that weighs 91.2 GeV.
close(invariant_mass((45.6, 45.6, 0, 0), (45.6, -45.6, 0, 0)), 91.2)
# 2. Two light particles that fly in the same direction weigh nothing together.
close(invariant_mass((10, 10, 0, 0), (20, 20, 0, 0)), 0)
print("The mass formula is correct.")

# 3. Invented collisions without any particle. The program must not "discover" anything.
false_alarms = 0
for _ in range(100):
    smooth = [math.exp(random.gauss(2.6, 1.1)) for _ in range(30000)]
    false_alarms += len(find_peaks(smooth))
print(f"100 invented data sets without particles: {false_alarms} false discoveries.")
assert false_alarms == 0

# 4. Hide an invented particle in the same data. The program must find it, and nothing else.
found = 0
for _ in range(100):
    secret = math.exp(random.uniform(math.log(1), math.log(80)))
    data = [math.exp(random.gauss(2.6, 1.1)) for _ in range(30000)]
    data += [random.gauss(secret, secret * 0.01) for _ in range(500)]
    peaks = find_peaks(data)
    if len(peaks) == 1 and abs(peaks[0]["mass"] / secret - 1) < 0.01:
        found += 1
print(f"100 data sets with one hidden particle: {found} found, with the mass correct within 1%.")
assert found >= 90
