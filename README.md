# Multi-Scale Brain Physics

Interactive website on how collective phenomena emerge from complex dynamical systems across the scales of the nervous system, from chemical signalling to the human connectome. Companion site of the poster *From Chemical Whispers to Human Connectomes* (NanoBioMedicine2026, Barcelona).

Author: Marc Piqué Fàbregas

## Structure

| Page | Content |
|---|---|
| `index.html` | Home: 3D *C. elegans* nervous system, the three clocks, the ladder of scales |
| `emergence.html` | Order parameters, Kuramoto synchronisation, neuronal avalanches |
| `patterns.html` | Peptide diffusion, Gray–Scott and Turing patterns |
| `neuron.html` | Hodgkin–Huxley, phase plane of I(Na,p)+I(K), Izhikevich types |
| `circuits.html` | Wilson–Cowan, random networks and chaos, exact mean field, Hopfield memory |
| `connectome.html` | 3D worm connectome with an excitable-network model and graph statistics |
| `tractography.html` | 3D human tractography viewer (HCP-1065 atlas) and whole-brain oscillators |
| `disease.html` | Network spread of pathology, seizures as bifurcations, early-warning signals |
| `mathlab.html` | Theorems, proof sketches and experiments: stability, bifurcations, chaos, numerics, graphs |
| `poster.html` | Poster summary, figure credits and references |

A palette menu in the header switches between colour schemes (Paper, Mist, High contrast, Graphite, Poster); `js/palette.js` defines them and remembers the choice in the browser.

Everything is static (HTML, CSS, JavaScript); simulations run in the browser. Libraries (three.js, KaTeX) and fonts are vendored in `vendor/` and `fonts/`, so the site has no external dependencies.

## Publish with GitHub Pages

Repository settings → Pages → Deploy from a branch → `main` / `(root)`.

## Data and licences

See `data/README.md`.
