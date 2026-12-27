# Electrochemical Flow Cell Explorer · R3

**[Open the interactive 3D explorer](https://markxt-30.github.io/electrochemical-flow-cell-explorer/)** · [Offline HTML](docs/index.html) · [STEP files and checksums](assets/step-manifest.json) · [Release guide](guides/publishing.md)

This interactive companion to the NTNU master's thesis *Design and digital optimisation of an electrochemical flow cell for in-situ corrosion microscopy* lets readers inspect the liquid cavity, see how a metal sample sits beneath the optical window and compare possible electrode assemblies.

The primary design question is how to maintain sufficiently uniform electrolyte flow over a 10 × 10 mm working electrode (WE) while keeping the surface visible to a microscope. A second question is how counter electrode (CE) placement and reference electrode (RE) sensing position might affect electrical measurements.

> **Scope of the evidence**
> Completed computational fluid dynamics (CFD) studies describe the original liquid cores with a no-slip WE wall. **The 26 electrode layouts are design proposals.** Their current and potential distributions, assembled hydraulic performance and physical operation have yet to be validated. The explorer calculates geometry and displays earlier results. It runs no CFD or electrochemical solver.

## Try a comparison

1. Start in **Reference designs** and choose **Compare**. TAP W4 has straight tapered walls. CUR W4 uses cubic transitions. Orbit by dragging, scroll to zoom and right-drag to pan.
2. Choose **W10B · Flush adapter pair** under **Inspect electrode concept**, then select **Assembly** and **Axial**. The two end blocks extend the 269 mm³ core to 349 mm³ of connected liquid. The pressure figures still refer to the original 269 mm³.
3. Choose **Duplicate to Exploratory** to modify an independent copy. Adjust the chamber or spacer, inspect the fit warnings and export JSON before closing the tab. **Reset** restores that variant's parent.

## Workspaces

| Workspace | What it shows |
| --- | --- |
| **Reference designs** | Locked TAP W4 and CUR W4 cores, their historical Fine-mesh results and an optional concept overlay. Compare keeps the two cameras synchronised. |
| **Exploratory design** | Editable copies, 15 additional drawing-derived presets and six worked examples. Unchanged source presets show historical CFD data. Edited variants show computed dimensions and a simulation status. |

Both workspaces include top, front, side and isometric views, orthographic and perspective projection, component inspection, layers, an optical clearance guide, adjustable sections and exploded views. The vertical scale is true to the design.

The electrode library spans W01–W20 with lettered alternatives. It includes single and paired bands, sidewall returns, flush ports, tees, sleeve electrodes, flow-through bays, remote references and a conductive window concept. W13C is an insulating hydraulic control. W17 is a system schematic. W18 distinguishes two liquids separated by a proposed frit.

The mechanical model includes a removable coupon and rear platen, sealing lands, rigid cassette, transparent window, frame, insulated connections and replaceable end modules. The geometry controls cover rectangular, square, rounded and circular chambers, linked or independent transitions, and external changes of cross-section. For instance, a 4 mm² circular terminal requires about 2.257 mm diameter, so the transition sits outside the 1 mm core.

## Hydraulic reference data

The W4 study used stationary incompressible water at nominal 20 °C, 0.5 mL/min and zero outlet gauge pressure. Flow follows +x. Both 26 mm cores contain a 16 × 12.25 × 1 mm chamber with 4 × 1 mm ports. The flush 100 mm² WE is centred at (13, 2, 0) mm.

| Original Fine-mesh metric | TAP W4 | CUR W4 |
| --- | ---: | ---: |
| Full core static pressure difference (Pa) | 0.3509433 | 0.3608461 |
| Sampled B–C pressure difference (Pa) | 0.130480 | 0.130510 |
| Mean WE shear stress (Pa) | 0.0042833 | 0.0042833 |
| WE shear coefficient of variation (%) | 2.713 | 2.754 |
| Speed coefficient of variation at z = 0.2 mm (%) | 2.807 | 2.845 |
| Speed coefficient of variation at z = 0.5 mm (%) | 2.862 | 2.881 |
| WE area below 0.00212615 Pa (mm²) | 0 | 0 |

TAP W4 is the provisional primary reference and CUR W4 is an alternative. The small differences do not establish a final optimum. A flush face with unchanged no-slip conditions can preserve the original flow problem. Added volumes, obstructions or changed boundaries need a separate hydraulic assessment.

[Reference data](src/design.mjs) and [drawing records](src/drawings.mjs) preserve the reported values and source page numbers from the thesis CFD compilation. The latter includes 15 earlier 2 mm port cases from the chamber and transition studies. Those drawings use their own coordinate origins. The viewer registers the WE to the W4 datum and lists the translation in **Dimensions & fit**.

## Downloads and offline use

To run locally, download [docs/index.html](docs/index.html) using **Download raw file** on GitHub, then open it in a WebGL 2 browser. The page includes its own scripts, styles, geometric definitions and STEP data. No account, local web server, CAD installation or COMSOL licence is required to use the viewer.

| Export | Contents |
| --- | --- |
| PNG | Current view with labels and any active section |
| GLB | Visible whole parts in their displayed positions, in metres. Clipping and annotation are display effects. |
| JSON | Assembled design parameters in millimetres, parent, change record and evidence status. **Open JSON** creates a new variant. |
| STEP | Precomputed liquid solids for the two locked parents, 15 unmodified source drawings and four checked examples X01–X04. Arbitrary edits do not generate STEP files. |

Reference STEP exports always contain the original liquid core. The 15 native drawing exports keep their original coordinates. X05 and X06 are visual exercises. Check the WE and terminal faces after CAD import. Variants live in the current tab. The app reads imported JSON locally.

## Building and testing

The website uses JavaScript, Three.js, WebGL 2, OrbitControls, GLTFExporter and Lucide. Node.js 22 or later, npm and esbuild reproduce the portable entry point. Playwright uses Chrome for the browser tests.

```sh
git clone https://github.com/markxt-30/electrochemical-flow-cell-explorer.git
cd electrochemical-flow-cell-explorer
npm ci
npm run check
npm run preview
```

Open the project path printed by the preview command. `npm run build` regenerates the page. `npm test` checks geometry, reference data, asset checksums and the published file list. `npm run test:browser` drives the local project path and an offline file. See the [release guide](guides/publishing.md) for deployment and live verification.

| Path | Purpose |
| --- | --- |
| [docs](docs/) | GitHub Pages entry point and `.nojekyll` |
| [src](src/) | Interface, geometry engine, electrode library, R3 examples and historical data |
| [assets/step](assets/step/) | 21 liquid-only files embedded in the release |
| [scripts](scripts/) | Static build and loopback preview |
| [tests](tests/) | Reference snapshot, geometry, release and browser checks |
| [guides](guides/) | Publication procedure and scope |

## Verification and next studies

Geometry checks cover sample containment, compatible faces, positive flow sections and selected fit conflicts. The original exported liquid solids underwent Open Cascade read-back checks. A matching checksum verifies the file delivered by the viewer. A successful geometry check cannot establish seal reliability, electrode performance or optical clearance.

- Confirm the microscope envelope, sample thickness, materials, sealing stack and available probe dimensions.
- Compare internal CE layouts at matched area and current with an independent stationary primary-current model. Evaluate a passive RE as a potential sensor.
- Recheck changed passages using matched hydraulic controls. Report core and extended pressure intervals separately.
- Revisit the preferred modules after the planned cross-section study and physical testing.

## Rights

No open-source licence is granted for the original research, design data or application. Third-party components retain their own terms in [Third-party notices](THIRD-PARTY-NOTICES.txt).
