# Xiao Huang

[Personal website](https://xiaohuang-6.github.io/). GitHub Pages serves the root of `main` directly. No build step or external JavaScript service is required.

## Preview and edit

Use an HTTP server that supports byte ranges so visitors can jump between chapters in the animation. On macOS with Ruby and WEBrick, run `ruby -run -e httpd . -b 127.0.0.1 -p 8080` in the repository and open [localhost](http://127.0.0.1:8080/).

- `index.html` contains the biography, projects and publications. Each `data-exhibit` has a matching case article. Keep those IDs stable for incoming links.
- `style.css` supplies typography, layout and controls. `studio.css` styles the project demonstrations, biography and recital.
- `script.js` handles navigation, project dialogs and the homepage viewer. `exhibits.js` controls the incident simulation, animated film and models. All automated motion stops off screen. Visitors who prefer reduced motion start with still images.
- `work/<id>/` contains the sharing preview for each project. With JavaScript enabled, the link opens the corresponding project on the main page. Keep the titles and descriptions in sync with the articles.
- `assets/Xiao_Huang_CV_Public.pdf` is the public CV. The two recital players connect to YouTube only after a visitor chooses a performance.

## Figures and sources

The Google Cloud demonstration uses synthetic data. Select a pattern, then compare the affected client with all clients. The shaded band has a fixed width for the example. The dashboard does not connect to a production system.

The EGFR ribbon and pocket come from [RCSB PDB 1M17](https://www.rcsb.org/structure/1M17), [Stamos, Sliwkowski and Eigenbrot (2002)](https://doi.org/10.1074/jbc.M207135200). The homepage shows chain A, residues 672–964, and erlotinib. The pocket view includes protein atoms within 5.5 Å of the ligand. The still image was rendered in Blender. `viewer.js` draws the ribbon using WebGL, with a CPU path in `software-viewer.js` for browsers without WebGL. Both use the same mesh.

The Blender film follows one illustrative sequence for [light-driven hole bifurcation](https://doi.org/10.1021/acscentsci.5c00803). The helices open toward the viewer and time is rescaled to show both branches. `kinetics.js` and `trace.js` solve a separate educational model with two holes, seven sites, 22 states, adjacent hops and absorbing endpoints. The CSV contains the model parameters, occupancies and split probabilities at 121 times. The separate MP4 download includes English captions, the two time scales and the DOI. The embedded player loads only the uncaptioned video and shows the explanation below it.

The FrontierPhysics landscape is an example of a local maximum. The failure analysis uses [Figure 6 of the preprint](https://arxiv.org/abs/2611.06910). The three-body demonstration integrates the [figure-eight orbit](https://annals.math.princeton.edu/articles/12364) with velocity Verlet in `orbit-physics.js`.

The graphene structures use a perturbed configuration per family (`s03_r1`) and periodic copies of the substrate near lithium. Data from [Sun and Huang, Computational Materials Science](https://doi.org/10.1016/j.commatsci.2026.115133), Table 5 and the [supplementary dataset](https://github.com/xiaohuang-6/Li-MACE-Battery-Machine-Learning-Li-DFT/tree/main/submission_data), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free energy cycle, solvent shell and state graph in `models.js` are diagrams.

Fonts are Inter and Source Serif 4 under the SIL Open Font License. Icons include Lucide and Simple Icons. The local Three.js module is a subset of version 0.188.0. License notices are in `assets/`.
