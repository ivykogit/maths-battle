# Tasks: Family Maths Battle

Status key: [ ] not started, [x] done. Commands use `npm.cmd`. Phases 7 to 10 need explicit user approval.

## Phase 1: Local PWA with solo practice (no back end)

- [x] 1.1 Scaffold Vite + React + TypeScript (strict), Tailwind CSS, vite-plugin-pwa, Vitest, ESLint
- [x] 1.2 Maths engine in `packages/engine`: seeded PRNG, 7 topics, distractors, independent verification (R3)
- [x] 1.3 Property tests: one correct option, four distinct options, verified answers, determinism, no duplicates
- [x] 1.4 Scoring in `packages/scoring` with tests (R5, local use only)
- [x] 1.5 Four fictional profiles (design section 10)
- [x] 1.6 Practice flow: choose topic and difficulty, ten questions, feedback and explanations (R2)
- [x] 1.7 Accuracy and completion-time tracking, local history (localStorage)
- [x] 1.8 Local practice leaderboard, labelled as local and practice-only
- [x] 1.9 PWA manifest, icons, service worker, offline shell
- [x] 1.10 README status table (no multiplayer claims)

Phase 1 notes:
- Screens use simple state navigation. React Router and lazy routes (design section 11) are deferred to Phase 5, when battle routes need deep links.
- `scripts\verify.cmd` runs type-check, lint, tests, icon generation and build, writing logs to `.verify\`.

## Phase 2: Pre-commit quality gate
- [ ] 2.1 Prettier and Husky pre-commit (lint, type-check, tests)

## Phase 3: Battle domain logic
- [ ] 3.1 Pure battle state machine and reducer with tests
- [ ] 3.2 `BattleService` interface in `packages/contracts`

## Phase 4: Simulated multiplayer (mock)
- [ ] 4.1 `MockBattleService` with bots and `BroadcastChannel`
- [ ] 4.2 Persistent "SIMULATED MULTIPLAYER" banner
- [ ] 4.3 Production build fails when `VITE_BACKEND=mock`

## Phase 5: Battle UI and leaderboards (mock-backed)
- [ ] 5.1 Lobby, countdown, question, reveal, results screens
- [ ] 5.2 Family leaderboards (week, month, all time, per topic)

## Phase 6: PWA polish and accessibility
- [ ] 6.1 Update prompt, reduced motion, WCAG 2.2 AA audit, Lighthouse at least 90

## Phase 7: Supabase back end (approval required)
- [ ] 7.1 Migrations, RLS, seed, Edge Functions, RLS and function tests

## Phase 8: Supabase integration (approval required)
- [ ] 8.1 `SupabaseBattleService`
- [ ] 8.2 Manual four-device test recorded in README before claiming real-time multiplayer

## Phase 9: Hosting on GitHub Pages (replaces Vercel; publishing needs user action)
- [x] 9.1 Vite base `/maths-battle/` (overridable with `BASE_PATH`), PWA id, scope and start URL under the base
- [x] 9.2 GitHub Actions workflow: check, build, smoke test, deploy (actions pinned to commit SHAs)
- [x] 9.3 CSP and referrer policy as meta tags (Pages cannot send custom headers)
- [x] 9.4 App-specific localStorage keys (all Pages sites of one account share an origin)
- [x] 9.5 README publishing guide for GitHub Desktop and GitHub Pages
- [ ] 9.6 User publishes the repository and enables Pages (Source: GitHub Actions)
- [ ] 9.7 Manual check on an iPhone and an Android phone after the first deployment

## Phase 10: GitHub (approval required)
- [ ] 10.1 Publish repository
