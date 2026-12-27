"""find_particles.py - the main program. Run it with:  python find_particles.py

It reads 100,000 real collisions from CERN, calculates the mass for every pair of muons, finds the
peaks and only then compares them with the list of known particles. It also saves data.js for the page.
"""
import base64
import json
import math
from array import array

from peaks import find_peaks
from physics import invariant_mass, read_events

# Official masses in GeV, from the Particle Data Group (https://pdg.lbl.gov), rounded.
KNOWN = {
    "rho / omega": 0.7827,
    "phi": 1.0195,
    "J/psi": 3.0969,
    "psi(2S)": 3.6861,
    "Upsilon(1S)": 9.4604,
    "Upsilon(2S)": 10.0234,
    "Upsilon(3S)": 10.3551,
    "Z boson": 91.188,
}


def name_of(mass):
    """The closest known particle, or None if nothing is within 2%."""
    name = min(KNOWN, key=lambda n: abs(KNOWN[n] / mass - 1))
    return name if abs(KNOWN[name] / mass - 1) < 0.02 else None


def save_for_page(events, masses, peaks):
    """The page needs all masses (packed as small numbers) and a few whole collisions from each peak."""
    low, high = math.log(0.25), math.log(300)
    packed = array("H", (max(0, min(65535, round((math.log(max(m, 0.25)) - low) / (high - low) * 65535)))
                         for m in masses))
    found = []
    for p in peaks:
        examples = [e for e, m in zip(events, masses) if abs(m - p["mass"]) < p["half"] / 3][:12]
        name = name_of(p["mass"])
        found.append({
            "name": name or "unknown", "official": KNOWN.get(name), "mass": round(p["mass"], 3),
            "half": round(p["half"], 4), "sigma": round(p["sigma"], 1), "extra": round(p["extra"]),
            "events": [[[*e[0][1:], e[2]], [*e[1][1:], e[3]]] for e in examples],
        })
    with open("data.js", "w") as file:
        file.write("// data.js - made by find_particles.py. MASSES are 100,000 masses, packed as text.\n")
        file.write(f'const MASSES = "{base64.b64encode(packed.tobytes()).decode()}";\n')
        file.write(f"const PEAKS = {json.dumps(found, separators=(',', ':'))};\n")


def main():
    events = read_events("events.csv")
    masses = [invariant_mass(muon1, muon2) for muon1, muon2, _, _ in events]
    peaks = find_peaks(masses)

    print(f"{len(events):,} collisions, {len(peaks)} peaks above 5 sigma\n")
    print("measured mass   sigma   extra pairs   closest particle   official mass   difference")
    for p in peaks:
        name = name_of(p["mass"])
        official = KNOWN.get(name)
        rest = f"{name:<16} {official:>11.3f} GeV {(p['mass'] / official - 1) * 100:>10.2f}%" if name else "unknown"
        print(f"{p['mass']:>9.3f} GeV {p['sigma']:>7.1f} {p['extra']:>13.0f}   {rest}")

    save_for_page(events, masses, peaks)
    print("\nSaved data.js. Open index.html to see the result.")


if __name__ == "__main__":
    main()
