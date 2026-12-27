"""peaks.py - finds the peaks. It does not know which particles exist or where to look.

The idea: most muon pairs come from nothing special, so their masses are spread smoothly.
A real particle always has the same mass, so many pairs pile up in one place. If the middle of a
window has many more pairs than its left and right neighbours expect, there is a particle.
"""
import math
from bisect import bisect_left

WIDTHS = (0.015, 0.03)           # half of the window: 1.5% and 3% of the mass
DISCOVERY = 5                    # physicists announce a discovery at 5 sigma
ENOUGH = 50                      # a few lucky pairs in an empty place are not a particle


def count(masses, low, high):
    """How many masses are between low and high? The list has to be sorted."""
    return bisect_left(masses, high) - bisect_left(masses, low)


def look_at(masses, center, width):
    """Compares one window with its two neighbours of the same size."""
    half = center * width
    middle = count(masses, center - half, center + half)
    left = count(masses, center - 3 * half, center - half)
    right = count(masses, center + half, center + 3 * half)
    expected = (left + right) / 2
    # Counting is never exact: a count of 100 jumps by about 10 (the square root) just by luck.
    luck = math.sqrt(expected + (left + right) / 4)
    sigma = (middle - expected) / luck if luck > 0 else 0
    return {"center": center, "half": half, "extra": middle - expected, "expected": expected, "sigma": sigma}


def measure(masses, peak):
    """The average mass of the extra pairs, without the ordinary ones under the peak."""
    c, h = peak["center"], peak["half"]
    inside = masses[bisect_left(masses, c - h):bisect_left(masses, c + h)]
    average = sum(inside) / len(inside)
    return (average * len(inside) - c * peak["expected"]) / peak["extra"]


def find_peaks(masses, low=0.4, high=150):
    """Slides the window over all masses and returns every peak above 5 sigma."""
    masses = sorted(masses)
    candidates = []
    center = low
    while center < high:
        candidates += [look_at(masses, center, width) for width in WIDTHS]
        center *= 1.002

    # The strongest peak first. Windows that touch a stronger peak only see its shoulder.
    peaks = []
    for c in sorted(candidates, key=lambda c: -c["sigma"]):
        if c["sigma"] < DISCOVERY:
            break
        if c["extra"] < ENOUGH:
            continue
        if all(abs(c["center"] - p["center"]) > c["half"] + p["half"] for p in peaks):
            c["mass"] = measure(masses, c)
            peaks.append(c)
    return sorted(peaks, key=lambda p: p["mass"])
