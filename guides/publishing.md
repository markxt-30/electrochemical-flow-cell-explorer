# Maintaining the R3 website

The [public explorer](https://markxt-30.github.io/electrochemical-flow-cell-explorer/) runs entirely in the visitor's browser. The [repository](https://github.com/markxt-30/electrochemical-flow-cell-explorer) is also public. Anyone can read its history, save the HTML and extract its data. Only people with repository write access can push changes. The package setting `private` prevents accidental npm publication.

## What belongs in this release

The two locked W4 cores and 15 earlier drawing-derived records include historical hydraulic data. The 26 electrode concepts and six examples demonstrate design possibilities. No electrode simulation results are included. The 21 authorised STEP files cover only the liquid in the W4 parents, the 15 native drawings and examples X01–X04. Their digests are in the [manifest](../assets/step-manifest.json).

Keep thesis reports, raw drawings, assembly CAD, experimental records, solver projects, local screenshots, personal correspondence and credentials outside this repository. Review any new research material with its owner before adding it, including anything embedded in HTML, assets or Git history. Removing a file from the latest commit leaves earlier versions accessible. Original research and code have no open-source licence. Retain [third-party notices](../THIRD-PARTY-NOTICES.txt).

## Prepare an update

1. Use Node.js 22 or newer, npm and a current Chrome installation. Start from a clean checkout of `main`. Run `git pull --ff-only` before editing.
2. Edit the files in `src/`. Keep reference data traceable to the original CFD study. Only update [the expected data](../tests/r3-reference.json) after an independent source check. Document any change in evidence status. Keep source STEP files and the manifest in sync.
3. Run the following from the repository root.

```sh
npm ci
npm run check
npm run preview
```

The check builds the standalone page, verifies geometry and reference data, drives the project URL locally and opens the offline file with networking blocked. Inspect the preview in both workspaces. Check comparison, labels, cross-sections and the affected exports. Stop preview with Ctrl+C. The generated module `src/reference-step.mjs` and `browser-checks/` stay local.

4. Stage only the reviewed source changes and the rebuilt `docs/index.html`. For example, after changing just the stylesheet, run

```sh
git add src/view.css docs/index.html
git diff --cached --name-status
git diff --cached -- src/view.css
git status --short
```

5. Check the staged files and all outgoing commits for secrets, personal details, undocumented results and extra CAD before pushing. Run `git log --stat origin/main..HEAD` to review local commits. A push to a public branch exposes those commits immediately. Use a descriptive commit message and push the reviewed changes to `main`.

## Publish and verify

In **Settings → Pages → Build and deployment**, use **Deploy from a branch**, **main**, **/docs**. GitHub serves the checked-in HTML directly. Keep `docs/.nojekyll` in place. See [GitHub's publishing source instructions](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). No custom workflow, server or access token is needed by the site.

Wait for the Pages deployment of the correct commit to succeed in [Actions](https://github.com/markxt-30/electrochemical-flow-cell-explorer/actions). From the same checkout, run this in PowerShell.

```powershell
$env:EFC_LIVE_URL = 'https://markxt-30.github.io/electrochemical-flow-cell-explorer/'
npm run test:live
```

On macOS or Linux, use `EFC_LIVE_URL=https://markxt-30.github.io/electrochemical-flow-cell-explorer/ npm run test:live`. The test checks the public response against the local HTML, exercises both workspaces, checks the 21 STEP downloads byte for byte, tests PNG, GLB and JSON, and reopens a saved design. Check browser errors, the [offline download](../docs/index.html) and changed documentation links before sharing.

For a functional regression, revert the affected commit, verify the restored build and publish the revert. For accidental disclosure, restrict access immediately, revoke any exposed credentials and review [GitHub's sensitive data removal guidance](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository).
