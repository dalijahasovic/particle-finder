# ParticleFinder

ParticleFinder reads 100,000 real collisions from the CMS detector at CERN and finds seven known particles in them, without being told which particles exist or where to look.

**Live demo:** https://dalijahasovic.github.io/particle-finder/

![Histogram of muon pair masses with seven marked peaks](screenshot.png)

On the page you can watch the discoveries appear while the number of collisions grows, look at every peak up close and turn a real collision in 3D.

## The idea

A heavy particle breaks apart before a detector can see it. Sometimes it breaks into two muons, and those can be measured. Energy and momentum are never lost, so the mass of the original particle can be calculated from the two muons:

`mass² = (E1 + E2)² - (p1 + p2)²`

Most pairs come from nothing special and have all kinds of masses. Pairs from the same kind of particle have almost the same mass and pile up in one place.

## How it finds a peak

1. Slide a window over all masses, from 0.4 to 150 GeV.
2. Compare the middle of the window with its left and right neighbours.
3. Calculate how unlikely the difference is if it were only luck.
4. Keep it only if it is above **5 sigma**, the rule physicists use for a discovery.
5. Subtract the ordinary pairs and measure the average mass.
6. Only now compare the result with the list of known particles.

## Results

Run `python find_particles.py` to repeat them. No packages are needed.

| Measured | Certainty | Particle | Official mass | Difference |
| --- | --- | --- | --- | --- |
| 0.779 GeV | 10.6 sigma | rho / omega | 0.783 GeV (omega) | 0.42% |
| 1.022 GeV | 11.6 sigma | phi | 1.020 GeV | 0.23% |
| 3.092 GeV | 210.7 sigma | J/psi | 3.097 GeV | 0.14% |
| 3.676 GeV | 14.5 sigma | psi(2S) | 3.686 GeV | 0.27% |
| 9.445 GeV | 37.7 sigma | Upsilon(1S) | 9.460 GeV | 0.16% |
| 10.056 GeV | 6.5 sigma | Upsilon(2S) | 10.023 GeV | 0.32% |
| 90.873 GeV | 86.4 sigma | Z boson | 91.188 GeV | 0.35% |

Every peak is a real particle and there are no false ones.

`python test.py` checks the method on invented data: in 100 data sets without any particle it found nothing, and in 100 data sets with one hidden particle it found 99.

## Files

| File | What it does |
| --- | --- |
| `physics.py` | Reads the collisions and calculates the mass |
| `peaks.py` | Finds the peaks |
| `find_particles.py` | Runs everything, prints the table and saves `data.js` |
| `test.py` | Checks the formula and the method |
| `events.csv` | 100,000 collisions, two muons in each |
| `index.html`, `style.css`, `app.js` | The page |

## Limits

- These events were selected for education. They are not meant for real physics results.
- The two window sizes were chosen by hand while looking at this data.
- The Upsilon(3S) is too close to its neighbour and is not separated.
- The 3D view is simplified. It shows the measured directions and the bending in the magnet, but not the real parts of the detector.

## Data and about

Data: CMS collaboration, Run 2011A, derived datasets prepared by Thomas McCauley, [CERN Open Data](https://opendata.cern.ch/record/545), licence CC0. The file here keeps only the columns that are needed. Official masses are from the [Particle Data Group](https://pdg.lbl.gov). This project is not connected with CERN.

This is a learning project, made with help from Claude, an AI assistant.
