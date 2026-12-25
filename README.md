# 🧮 Maths Battle

### Interactive Mathematics Learning | TypeScript | Progressive Web App

### 🎮 Play Maths Battle
[🚀 Launch Maths Battle](https://ivykogit.github.io/maths-battle/)

Maths Battle is a mobile-friendly Progressive Web App (PWA)
designed to make mathematics practice engaging and accessible
for children and families.

The application supports independent learning through
interactive maths challenges, instant explanations,
performance tracking and offline practice.

The project also explores real-time multiplayer functionality
to enable family members to compete across separate devices.

Originally developed with UK 11+ mathematics preparation
in mind, Maths Battle combines educational application
development with modern web technologies.

Specifications: [`.kiro/specs/family-maths-battle`](.kiro/specs/family-maths-battle/).

## Status

| Capability | Status |
|------------|--------|
| Solo practice (10 questions, 4 options, explanations) | Implemented (local) |
| Topics: fractions, decimals, percentages, HCF, LCM, algebra, 11+ word problems | Implemented (local) |
| Accuracy and completion-time tracking | Implemented (local) |
| Local practice leaderboard (this device only) | Implemented (local) |
| PWA install and offline practice | Implemented (local) |
| Four fictional development profiles | Implemented (local) |
| GitHub Pages deployment | Deployed via GitHub Pages |
| Simulated multiplayer (mock) | Not started |
| Real-time multiplayer across devices (Supabase) | Not started |
| Server-validated ranked battle scores | Not started |
| Family leaderboards shared across devices | Not started |

Status values: Not started, Implemented (local), Verified (Supabase, separate devices). Real-time multiplayer is not described as working until it has been tested on separate devices against a real Supabase project.

## Requirements

- Node.js 24 or later
- On Windows PowerShell, use `npm.cmd` (PowerShell blocks `npm.ps1`).

No accounts, credentials or cloud services are needed. The app has no back end.

## Commands

```powershell
npm.cmd install            # install pinned dependencies
npm.cmd run dev            # dev server at http://localhost:5173/maths-battle/
npm.cmd run check          # type-check, lint and run all tests
npm.cmd run build          # production build into dist/
npm.cmd run preview        # serve the build at http://localhost:4173/maths-battle/
npm.cmd run smoke:pages    # with preview running: check every asset loads under /maths-battle/
npm.cmd run icons          # regenerate PWA icons in public/
```

`scripts\verify.cmd` runs type-check, lint, tests, icons and build in one go and writes logs to `.verify\`.

## Data and privacy

- Practice history and the chosen profile are saved in the browser's `localStorage`. They stay on that device and that browser only. Nothing is sent over the network, and there are no analytics.
- Each phone, tablet or computer keeps its own separate history. Clearing the browser's site data deletes it.
- The profiles (Captain Comet, Professor Pip, Zara Zigzag, Grandmaster Gus) are fictional.

## Publishing to GitHub Pages with GitHub Desktop

The site will be public at `https://<your-github-username>.github.io/maths-battle/`.

The workflow in `.github/workflows/deploy-pages.yml` builds, tests and deploys the site each time commits reach the `main` branch on GitHub. Nothing is published until you push.

### 1. Check before publishing

1. Run `cmd /c scripts\verify.cmd` and confirm every log in `.verify\` ends with `RESULT=PASS`.
2. Run `npm.cmd run preview`, open http://localhost:4173/maths-battle/ and play one practice round.
3. Confirm no secrets are about to be committed. This project has none, and `.env*` files are git-ignored.

### 2. Create the repository with GitHub Desktop

1. Open GitHub Desktop and sign in with your **personal** GitHub account (**File > Options > Accounts**).
2. **File > Add local repository**, then choose the `maths-battle` folder. It is already a Git repository.
3. In the **Changes** tab, check the file list. `node_modules`, `dist`, `dev-dist` and `.verify` must **not** appear; `.gitignore` excludes them.
4. Write a summary such as `First public release` and click **Commit to main**.
   - If your branch is called `master`, rename it to `main` (**Branch > Rename**), or change `branches: [main]` in the workflow file.
5. Click **Publish repository**.
   - Name: **`maths-battle`** (the site path comes from the repository name).
   - Untick **Keep this code private** if you are on a free GitHub plan. GitHub Pages for private repositories needs a paid plan.
   - Click **Publish repository**.

### 3. Turn on GitHub Pages (one time)

1. On github.com, open the repository and go to **Settings > Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

### 4. Deploy

1. Go to the **Actions** tab. If the first run failed because Pages was not enabled yet, open it and click **Re-run all jobs**. Otherwise, choose **Deploy to GitHub Pages > Run workflow**.
2. Wait for both the **build** and **deploy** jobs to show a green tick (about 2 minutes).
3. The site address appears on the **deploy** job and under **Settings > Pages**.

### 5. Later updates

Commit in GitHub Desktop, then click **Push origin**. The workflow deploys automatically. Open copies of the app show "A new version is ready" with an **Update** button, and never reload in the middle of a round.

### Check on phones

| Device | How to install | Check |
|--------|----------------|-------|
| iPhone or iPad (Safari) | Share > **Add to Home Screen** | Opens full screen, practice works, history kept after closing |
| Android (Chrome) | Menu > **Install app** | Same as above |
| Any | Turn on aeroplane mode after the first visit | App still opens and practice works offline |

## Layout

```
packages/engine        Pure question generators with independent answer verification
packages/scoring       Scoring and ranking rules (accuracy first, time as tiebreaker)
src/                   React PWA (profiles, practice, leaderboard, progress)
scripts/               Icon generator, Pages smoke test, local verify script
.github/workflows/     GitHub Pages build and deploy
```
