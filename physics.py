"""physics.py - the only physics in this project: how to weigh a particle that no longer exists.

A heavy particle lives for a tiny moment and then breaks into two muons. The detector never sees
the heavy particle, only the two muons. But energy and momentum are never lost, so from the two
muons we can calculate the mass of the particle they came from. This is called invariant mass.
"""
import csv
import math


def invariant_mass(muon1, muon2):
    """Each muon is (energy, px, py, pz). The result is in GeV. A proton weighs about 0.94 GeV."""
    energy = muon1[0] + muon2[0]
    px = muon1[1] + muon2[1]
    py = muon1[2] + muon2[2]
    pz = muon1[3] + muon2[3]
    mass_squared = energy ** 2 - px ** 2 - py ** 2 - pz ** 2      # Einstein: E^2 = m^2 + p^2
    return math.sqrt(max(0, mass_squared))                         # rounding can give a tiny minus


def read_events(file_name):
    """Reads the collisions. Every row of the file is one collision with two muons."""
    events = []
    with open(file_name, newline="") as file:
        for row in csv.DictReader(file):
            muon1 = tuple(float(row[name]) for name in ("E1", "px1", "py1", "pz1"))
            muon2 = tuple(float(row[name]) for name in ("E2", "px2", "py2", "pz2"))
            events.append((muon1, muon2, int(row["Q1"]), int(row["Q2"])))
    return events
