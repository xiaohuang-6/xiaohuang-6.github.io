# Xiao Huang

[Personal website](https://xiaohuang-6.github.io/) for scientific AI, ML systems and computational chemistry. GitHub Pages publishes the repository root from `main`. No build step or remote JavaScript dependencies.

## Preview

Run `python3 -m http.server 8080 --bind 127.0.0.1` here and visit [the local preview](http://127.0.0.1:8080/). Use HTTP so the browser can load the optional WebGL viewer and kinetics module. Main text, publications, project links and the public CV work without JavaScript.

## Editing

- In `index.html`, each project link points to a matching article by ID. Keep IDs stable for direct links. Update the visible filter counts if publication tags change.
- `script.js` handles navigation, dialogs and interactive charts. `viewer.js` and `assets/egfr.bin` load only on 3D interaction. The still image remains available without WebGL. Video players load on request.
- `kinetics.js` computes the probabilities for a 22-state educational charge-transfer model with absorbing ends. See [the 2025 paper](https://doi.org/10.1021/acscentsci.5c00803) for the underlying equations and the paper’s boundary conditions.
- Use the public CV only. The operations diagram uses synthetic signals.

## Visuals and data

The EGFR ribbon shows chain A, residues 672–964, and erlotinib from [RCSB PDB 1M17](https://www.rcsb.org/structure/1M17), [Stamos, Sliwkowski and Eigenbrot (2002)](https://doi.org/10.1074/jbc.M207135200). The render and WebGL mesh use the same coordinates, with a smoothed backbone, stylized radii and colors. The project covers are conceptual illustrations.

The graphene renders use one perturbed frame per family (`s03_r1`) with periodic substrate copies. Data from [Sun and Huang, Computational Materials Science](https://doi.org/10.1016/j.commatsci.2026.115133), Table 5 and the [supplementary dataset](https://github.com/xiaohuang-6/Li-MACE-Battery-Machine-Learning-Li-DFT/tree/main/submission_data), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The cover art and atomic structures were rendered locally with Blender Cycles.

Inter and Source Serif 4 are self-hosted under the SIL Open Font License. Interface icons use Lucide and brand marks include Simple Icons. License notices are in `assets/`.
