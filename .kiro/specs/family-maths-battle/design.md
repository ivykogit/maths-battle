# Design: Family Maths Battle

Revision 2. Covers R1 to R8 and N1 to N4 in `requirements.md`. No AWS services are used.

## 1. Technology Choices

| Area | Choice | Notes |
|------|--------|-------|
| Language | TypeScript, strict mode | Shared across client, engine, and Edge Functions. |
| UI | React + Vite | |
| Styling | Tailwind CSS | Version chosen and pinned at install time, with approval. |
| PWA | `vite-plugin-pwa` (Workbox) | Manifest, service worker, update prompt. |
| Routing | React Router, lazy routes | |
| Client state | React state + small store for battle view | Server is the source of truth. |
| Validation | zod | Same schemas on client and Edge Functions. |
| Database | Supabase PostgreSQL | RLS on every table. |
| Real-time | Supabase Realtime (Postgres Changes on RLS-protected tables) | Presence is used for connection status only. |
| Auth | Supabase Auth | Parent accounts. |
| Server logic | Supabase Edge Functions (Deno, TypeScript) | Secure answer validation and ranked scoring. |
| Hosting | Vercel (subject to approval) | Static hosting with SPA rewrite and security headers. |
| Tests | Vitest, fast-check, Testing Library, Playwright | |
| Quality | ESLint, Prettier, `tsc --noEmit`, Husky pre-commit | Zero warnings. |

Every dependency is proposed to the user and approved before installation. Versions are pinned exactly. Commands use `npm.cmd`.

## 2. Architecture

```mermaid
flowchart LR
  subgraph Device[Player device - PWA]
    UI[React UI]
    SW[Service worker]
    ENG[Maths engine - practice]
    BS[BattleService interface]
  end
  UI --> ENG
  UI --> BS
  BS -->|VITE_BACKEND=mock| MOCK[MockBattleService<br/>in-memory + BroadcastChannel + bots]
  BS -->|VITE_BACKEND=supabase| SB[SupabaseBattleService]
  SB -->|RLS reads + Realtime| PG[(Supabase Postgres)]
  SB -->|HTTPS commands| EF[Edge Functions]
  EF -->|service role| PG
  EF --> ENGS[Shared maths engine + scoring]
```

Principles:

1. **Interface first.** The UI depends only on `BattleService`. Mock and Supabase implementations are interchangeable.
2. **Server is authoritative** for question selection, timing, scoring, ranking in Supabase mode.
3. **Pure shared packages.** The maths engine and scoring have no I/O and no dependencies, so the browser (practice, mock) and Deno (Edge Functions) both use them.
4. **Answers stay on the server** in Supabase mode. Clients receive questions without `correctIndex`.
5. **Mock is dev-only** and is removed from production bundles (section 9).

## 3. Repository Layout

```
maths-battle/
  .kiro/specs/family-maths-battle/   requirements.md, design.md, tasks.md
  packages/
    engine/        pure question generators, verification, distractors
    scoring/       pure scoring, ranking, leaderboard maths
    contracts/     zod schemas, DTO types, BattleService interface
  src/
    app/           routes, providers, layout
    features/      profiles, practice, battle, leaderboard, progress
    services/
      mock/        MockBattleService (dev only)
      supabase/    SupabaseBattleService
    components/
    styles/
  supabase/
    migrations/    SQL: tables, RLS policies, indexes
    functions/     Edge Functions (one folder each)
    seed.sql       fictional development data
  e2e/             Playwright tests
  public/          icons
  README.md        status table
```

`packages/*` are npm workspaces. Edge Functions import the engine, scoring, and contracts by relative path, so they must use only Deno-compatible code with no Node APIs and no bare npm imports inside `packages/engine` and `packages/scoring`.

## 4. Maths Engine (R3)

```ts
type Topic = 'fractions' | 'decimals' | 'percentages' | 'hcf' | 'lcm' | 'algebra' | 'wordproblems';
type Difficulty = 'easy' | 'medium' | 'hard';

interface Question {
  id: string;                       // hash(seed, index)
  topic: Topic; subtopic: string; difficulty: Difficulty;
  prompt: PromptPart[];             // structured, no raw HTML
  options: [Option, Option, Option, Option];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: PromptPart[];
}
type PublicQuestion = Omit<Question, 'correctIndex' | 'explanation'>;
```

`PromptPart` is a tagged union (`text`, `fraction`, `power`, `expr`, `money`) rendered by React components.

Pipeline:

1. Seeded PRNG drives all choices.
2. Select generators for topic and difficulty. Avoid repeating subtopic and parameter combinations in one set.
3. Each generator returns the answer and error-based distractors (for example adding denominators, not simplifying, swapping HCF and LCM, sign errors, forgetting a step in a word problem).
4. Distractors are de-duplicated and topped up if fewer than three are valid.
5. `verify(draft)` recomputes the answer by an independent method. Failure discards the draft.
6. Options are shuffled by the seeded PRNG.

`generateSet(seed, topic | 'mixed', difficulty, 10)`. Mixed balances topics, with no topic over three questions. Word problems compose the other topics in UK contexts.

## 5. Identity and Access (R1, N1)

- A parent signs in with Supabase Auth (email and password, MFA optional later). They own one `families` row.
- Child profiles are `players` rows. Devices select a profile after the parent signs in. An optional four-digit PIN is hashed in the database by an Edge Function (bcrypt through `pgcrypto`, cost 12 or more) and never returned.
- Edge Functions receive `playerId` in the request. They verify the player belongs to a family owned by the JWT subject. Direct client use of another family's player IDs fails.
- Limitation (open question 1): all profiles under one parent login are mutually trusted.

### RLS summary

| Table | Client SELECT | Client write |
|-------|---------------|--------------|
| `families` | Owner | Owner (name only) |
| `players` | Family owner | Owner (via Edge Function for PIN fields) |
| `battles` | Family members | None (Edge Functions) |
| `battle_players` | Family members | None |
| `battle_questions` (public view, no answers) | Family members | None |
| `battle_secrets` | **None** | **None** |
| `battle_answers` | Own family, only closed questions (via view) | None |
| `question_results` | Family members | None |
| `battle_results` | Family members | None |
| `player_stats` | Family members | None |
| `practice_sessions` | Own player | Insert for own player |

Every policy follows default deny. A SQL test suite (pgTAP or scripted checks) proves cross-family reads and direct writes fail.

## 6. Data Model

| Table | Key columns |
|-------|-------------|
| `families` | id, owner_id (auth.users), name |
| `players` | id, family_id, display_name, avatar_id, year_group, role, pin_hash |
| `battles` | id, family_id, join_code, host_player_id, topic, difficulty, status, current_index, question_opened_at, question_deadline, time_limit_ms, version, created_at, completed_at |
| `battle_players` | battle_id, player_id, connected_at, last_seen_at, left_at |
| `battle_questions` | battle_id, idx, public_question (jsonb) |
| `battle_secrets` | battle_id, seed, correct_indexes, explanations |
| `battle_answers` | battle_id, idx, player_id, option_index, received_at, elapsed_ms, correct. Primary key (battle_id, idx, player_id) gives first-answer-wins. |
| `question_results` | battle_id, idx, correct_index, explanation, marks (jsonb) |
| `battle_results` | battle_id, family_id, standings (jsonb), completed_at |
| `player_stats` | player_id, period, topic, battles, wins, correct, answered, total_ms |
| `practice_sessions` | id, player_id, topic, difficulty, correct, total, duration_ms, created_at |

`battle_questions` for index N is inserted only when question N opens, so later questions are not visible early. Answer rows are not visible to clients until their question closes, which prevents copying (served through a view filtered on `question_results` existence).

Join codes use `ABCDEFGHJKMNPQRSTUVWXYZ23456789`, six characters, unique among open battles in the family.

## 7. Battle Protocol

### 7.1 State machine

```mermaid
stateDiagram-v2
  [*] --> LOBBY: create-battle
  LOBBY --> COUNTDOWN: start-battle (2-4 players)
  COUNTDOWN --> ACTIVE: 3s elapsed, open Q1
  ACTIVE --> REVEAL: all answered or deadline
  REVEAL --> ACTIVE: pause elapsed, open next
  REVEAL --> COMPLETE: Q10 revealed
  LOBBY --> ABANDONED: <2 players 60s
  ACTIVE --> ABANDONED: <2 connected 60s
```

### 7.2 Edge Functions

| Function | Purpose |
|----------|---------|
| `create-battle` | Validates topic and difficulty. Generates seed and join code. Writes `battles` and `battle_secrets`. |
| `join-battle` | Validates code format, finds an open battle in the caller's family, checks player count (max 4). Rate-limited. Rejoin returns a snapshot. |
| `start-battle` | Host only, 2 to 4 players. Sets COUNTDOWN with server timestamps. |
| `submit-answer` | Validates participant, current index, ACTIVE status, `optionIndex` 0 to 3, and deadline plus small grace. Inserts the answer with server `received_at`. Duplicate returns the stored answer. |
| `advance-battle` | Idempotent. Moves state only if a server-side condition holds, using `version` for optimistic locking. Closes questions by writing `question_results` and reading `battle_secrets`. On completion, computes standings with `packages/scoring`, writes `battle_results`, and updates `player_stats`. |
| `heartbeat` | Updates `last_seen_at`. |
| `get-snapshot` | Returns current battle state for reconnect, after calling the same lazy-advance logic. |
| `delete-player` | Parent only. Removes player data. |

All functions use one shared module for: JWT verification, `assertFamilyMember`, zod parsing, rate limiting, redacted logging, and generic errors.

### 7.3 Timing without schedulers

No EventBridge equivalent is required.

- Every connected client calls `advance-battle` when its countdown ends or when it sees everyone answered. The call is conditional and idempotent, so duplicates do nothing.
- `get-snapshot`, `heartbeat`, and `submit-answer` also run the same lazy-advance check, so any activity moves an overdue battle forward.
- Option, only with approval later: a `pg_cron` job calling `advance-battle` for overdue battles as a safety net.
- Elapsed time is `received_at - question_opened_at`, both server clock (R5.4). Client countdowns are for display, using a measured server-time offset.

### 7.4 Real-time delivery

Clients subscribe to Postgres Changes for `battles`, `battle_players`, `battle_questions`, `question_results`, and `battle_results`, filtered by `battle_id`. RLS applies to Realtime, so only family members receive events. "Player answered" is derived from a `battle_players` field or answer counter that exposes no choice. On reconnect the client calls `get-snapshot`, then resumes subscriptions. Events older than the held `version` are ignored.

### 7.5 Disconnects

Heartbeat every 5 seconds. A player counts as disconnected after 15 seconds. Unanswered questions score incorrect with the full time limit. Fewer than two connected players for 60 seconds gives ABANDONED and no ranked result.

## 8. Scoring and Ranking (R5)

Pure functions in `packages/scoring`:

```ts
score(run, limitMs): { correct: number; totalMs: number }
rank(runs, limitMs): Standing[]
leaderboardOrder(stats): LeaderboardRow[]
```

- `totalMs` = sum of capped `elapsedMs` for answered questions plus `limitMs` per unanswered question.
- Sort by `correct` descending, then `totalMs` ascending. Ties share a rank (1, 1, 3).
- Leaderboard: accuracy descending, average time ascending, wins descending.

In Supabase mode, only `advance-battle` calls these functions with server data. The client only displays results.

## 9. Local Mock Multiplayer (R8)

```ts
interface BattleService {
  createBattle(input): Promise<BattleSnapshot>;
  joinBattle(code, playerId): Promise<BattleSnapshot>;
  startBattle(id): Promise<void>;
  submitAnswer(id, index, optionIndex): Promise<void>;
  heartbeat(id): Promise<void>;
  getSnapshot(id): Promise<BattleSnapshot>;
  subscribe(id, onEvent): Unsubscribe;
  readonly mode: 'mock' | 'supabase';
}
```

`MockBattleService`:

- Runs the same state machine rules in memory, using the shared engine and scoring.
- Syncs between browser tabs with `BroadcastChannel`, and adds fictional bots that answer after a random delay with a set accuracy.
- Keeps answers in memory. This is acceptable only because mock mode is not a trust boundary.
- Every battle screen shows a fixed banner, "SIMULATED MULTIPLAYER. Not connected to other devices."
- Leaderboards in mock mode are labelled "Simulated data".

Selection and safeguards:

- `VITE_BACKEND` is `mock` by default and `supabase` when configured.
- `src/services/index.ts` uses a dynamic import behind `import.meta.env.DEV` or an explicit `VITE_ALLOW_MOCK` flag. Production builds fail with a clear error if `VITE_BACKEND=mock` (build check in `vite.config.ts`).
- `SupabaseBattleService` is only loaded when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` exist. No credentials are needed for initial development.

## 10. Fictional Development Profiles

Family: "Testington Family". None represents a real person.

| Display name | Avatar | Year | Role |
|--------------|--------|------|------|
| Captain Comet | rocket | 6 | child |
| Professor Pip | owl | 5 | child |
| Zara Zigzag | lightning | 6 | child |
| Grandmaster Gus | robot | adult | parent |

Mock mode creates them in memory. `supabase/seed.sql` contains the profile rows only. Auth users and passwords are created by a documented manual step using environment variables, never committed.

## 11. Front End (R7)

Routes (all lazy): `/` profile picker, `/home`, `/practice`, `/practice/play`, `/battle/new`, `/battle/join`, `/battle/:id` (lobby, countdown, question, reveal, results driven by status), `/leaderboard`, `/progress`.

UI principles:

- Mobile first, large answer buttons (at least 56 px high).
- Answers show a letter and text. Colour is never the sole indicator.
- `prefers-reduced-motion` disables animation. Tailwind `motion-reduce:` variants apply.
- Live regions (`aria-live="polite"`) announce question changes and results.
- Offline banner. Battle actions disabled offline.

PWA:

- Manifest with 192, 512, and maskable icons, `display: standalone`.
- Workbox precaches shell and engine. Supabase calls are never cached.
- `registerType: 'prompt'`, and the update prompt is suppressed during a battle.

## 12. Hosting (GitHub Pages)

Revision 3 replaces Vercel with GitHub Pages.

- Project site at `https://<user>.github.io/maths-battle/`. Vite `base` is `/maths-battle/`, set from the Pages base path in CI (`BASE_PATH`).
- `.github/workflows/deploy-pages.yml`: `npm ci`, check, build, smoke test under the base path, then deploy. Actions are pinned to commit SHAs. Permissions: `contents: read`, `pages: write`, `id-token: write`.
- GitHub Pages cannot send custom headers. HTTPS and HSTS are provided by GitHub. CSP and referrer policy are meta tags injected at build time. `X-Frame-Options`, `X-Content-Type-Options` and CSP `frame-ancestors` cannot be set, which is an accepted limit for a static app with no accounts or personal data.
- All `<user>.github.io` project sites share one origin, so localStorage keys use the `familyMathsBattle.` prefix and the service worker scope is `/maths-battle/`.
- When Supabase is added (Phase 7), the CSP `connect-src` must allow the Supabase project origin and its `wss` origin. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are public by design. The service-role key stays an Edge Function secret only.
- Nothing is published without the user pushing to `main`.

## 13. Testing Strategy

- **Engine**: property tests over thousands of seeds for one correct option, four distinct options, verification, determinism, and no duplicates.
- **Scoring**: ties, all timeouts, capped times, shared ranks.
- **State machine**: pure reducer tests, including duplicate and out-of-order commands.
- **Mock service**: four players (bots and tabs) reach COMPLETE with identical questions.
- **Components**: accessibility, keyboard, reduced motion, simulated banner always visible in mock mode.
- **Build check**: production build fails in mock mode.
- **RLS and Edge Function tests** (phase 7): cross-family read denied, direct inserts into `battle_answers` and `battle_results` denied, `battle_secrets` unreadable with anon and user keys.
- **E2E**: Playwright, four contexts, mock first, then Supabase.
- **Manual cross-device test** (phase 8): four physical devices or browsers on separate machines against a real Supabase project, recorded in `README.md` before any "verified" claim.

## 14. Risks and Mitigations

| Risk | Mitigation |
|------|-----------|
| Postgres Changes latency or RLS cost under load | Four players per room is small. Measure in phase 8. Fall back to Broadcast channels if needed. |
| Edge Function cold starts affect answer timing | Server timestamps are taken on receipt. Variance affects all players similarly. Measure. |
| Battle stalls if all clients drop | Lazy advance on any activity, abandonment rule, optional `pg_cron`. |
| Wrong answers harm learning | Independent verification and property tests. |
| Mock logic diverges from server logic | Both use the same engine, scoring, and state-machine module. |
| Join code guessing | Family scoping, short lifetime, rate limit. |
| Shared parent login across profiles | Optional PIN, documented limitation. |
| Children's data | Data minimisation, no trackers, parent deletion. ICO Children's Code review before real users. |
| Deno cannot import some Node code | Keep `engine`, `scoring`, `contracts` dependency-free (except zod via a Deno-compatible import map). |
