# Xiao Huang

[Personal website](https://xiaohuang-6.github.io/). GitHub Pages serves the root of `main` directly. No build step or external JavaScript service is required.

## Preview and edit

Use an HTTP server that supports byte ranges so visitors can jump between chapters in the animation. On macOS with Ruby and WEBrick, run `ruby -run -e httpd . -b 127.0.0.1 -p 8080` in the repository and open [localhost](http://127.0.0.1:8080/).

- `index.html` contains the biography, projects and publications. Each `data-exhibit` has a matching case article. Keep those IDs stable for incoming links.
- `style.css` sets the site typography, layout and controls. `studio.css` styles the figures and the interactive calculations. `pipeline.css` lays out the Google Cloud animation at the width available to the figure.
- `script.js` handles navigation, project dialogs and the homepage viewer. `exhibits.js` controls the incident simulation, animated film and models. The EGFR ribbon rotates until paused. The featured figures play once when they enter the viewport. The six smaller projects wait for input when displayed side by side. In a single column or an open article they can play one guided sequence. Choosing a step pauses the figure. Motion stops off screen. Visitors who prefer reduced motion start with still images.
- `work/<id>/` contains the sharing preview for each project. With JavaScript enabled, the link opens the corresponding project on the main page. Keep the titles and descriptions in sync with the articles.
- `assets/Xiao_Huang_CV_Public.pdf` is the public CV. The two recital players connect to YouTube only after a visitor chooses a performance.

## Figures and sources

The [Google Cloud example](https://xiaohuang-6.github.io/#cloud) follows four metadata reads by a fictional client called Atlas. The 5 PB of logs, 100 GB of summaries and time to triage refer to the internship. The requests, warning text, timings and model parameters in the animation are illustrative. The site uses no customer data or Google source code.

[`pipeline.js`](pipeline.js) shows how the logs turn into a wait fraction, how a forecast catches a change and how the on-call team can inspect a saved request. In the spike example, four attempts spend a combined 419 ms waiting out of 1,000 ms, or 41.9%. Those timings are constructed to reproduce the simulated observation for the window starting at 09:27, rounded to one decimal place. The first flagged window starts at 09:24:30. The alert narrows the search. An engineer still needs to trace the cause. Select a heading to pause at a step, or open **Compare Atlas with all clients** to change its share of the traffic.

[`forecast.js`](forecast.js) fits a local level and two Fourier harmonics with a Kalman filter over 600 simulated observations at 30-second intervals. The next 91 points span 45 minutes, including both endpoints. The shaded band is the central 95% predictive interval under the assumed Gaussian model. The flag is one-sided. The figure shows the last 30 minutes of the five-hour training history. For the comparison, both groups start with the same baseline and the same average request duration. If the client has share *s* and its delay rises by *d* percentage points, the service average rises by *s × d*. Change the share or the pattern to see which alerts fire.

Run `node --test tests/figures.test.mjs` with Node 22.12 or newer to check the forecast, traffic weighting, conservation of charge in the teaching model and the position and velocity of each body after one orbit. The tests need no packages or network access.

The EGFR ribbon and pocket come from [RCSB PDB 1M17](https://www.rcsb.org/structure/1M17), [Stamos, Sliwkowski and Eigenbrot (2002)](https://doi.org/10.1074/jbc.M207135200). The homepage shows chain A, residues 672–964, and erlotinib. The pocket view includes protein atoms within 5.5 Å of the ligand. The still image uses the same view as the first frame of the interactive model. `viewer.js` draws the ribbon using WebGL, with a CPU path in `software-viewer.js` for browsers without WebGL. Both use the same mesh.

The Blender film follows one illustrative sequence for [light-driven hole bifurcation](https://doi.org/10.1021/acscentsci.5c00803). The helices open toward the viewer and time is rescaled to show both branches. `kinetics.js` and `trace.js` solve a separate educational model with two holes, seven sites, 22 states, adjacent hops and absorbing endpoints. The CSV contains the model parameters, occupancies and split probabilities at 121 times. The separate MP4 download includes English captions, the two time scales and the DOI. The embedded player loads only the uncaptioned video and shows the explanation below it.

The FrontierPhysics dot plot reconstructs the counts in [Figure 6](https://arxiv.org/pdf/2611.06910#page=10) for GPT-6 Astra (xhigh). Dots are grouped by outcome. Their order has no significance. The two examples are from Table 5, [task 6](https://arxiv.org/pdf/2611.06910#page=27) and [task 54](https://arxiv.org/pdf/2611.06910#page=32). The optional two-peak landscape illustrates a local maximum. The three-body demonstration integrates the [figure-eight orbit](https://annals.math.princeton.edu/articles/12364) with velocity Verlet in `orbit-physics.js`.

The graphene structures use a perturbed configuration per family (`s03_r1`) and periodic copies of the substrate near lithium. Data from [Sun and Huang, Computational Materials Science](https://doi.org/10.1016/j.commatsci.2026.115133), Table 5 and the [supplementary dataset](https://github.com/xiaohuang-6/Li-MACE-Battery-Machine-Learning-Li-DFT/tree/main/submission_data), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free energy cycle, solvent shell and state graph in `models.js` are diagrams.

Fonts are Inter and Source Serif 4 under the SIL Open Font License. Icons include Lucide and Simple Icons. The local Three.js module is a subset of version 0.188.0. License notices are in `assets/`.
