# Requirements: Family Maths Battle

Revision 2. Replaces the AWS-based draft. The stack is React, TypeScript, Vite, Tailwind CSS and vite-plugin-pwa on the front end, Supabase on the back end (later phases), and GitHub Pages for hosting (design.md section 12).

## 1. Introduction

Family Maths Battle is a mobile-friendly Progressive Web App (PWA). Family members compete in short multiplayer maths battles from separate devices, and also practise alone. Content targets UK 11+ examination preparation.

### 1.1 Assumptions (to confirm)

| # | Assumption |
|---|------------|
| A1 | A family is the tenancy unit. Every player belongs to one family. Battles and leaderboards never cross families. |
| A2 | Development uses four fictional profiles. No real names, photos, or data of real children appear in code, fixtures, or tests. |
| A3 | A battle has 2 to 4 players. All players receive the same ten questions in the same order. |
| A4 | Players include children, so the app follows the UK Children's Code principles: data minimisation, no tracking, no public profiles. |
| A5 | Content is aligned to Year 5 and Year 6 and 11+ style questions, written originally. No copyrighted past-paper content is copied. |
| A6 | The first release has no payments, ads, chat, or free-text messaging. |
| A7 | A parent account (Supabase Auth) owns a family. Child profiles are database rows, not auth users. |

### 1.2 Delivery Status Rules

These rules apply to all documentation, UI text, and reports.

1. Real-time multiplayer SHALL NOT be described as working until it has been tested across at least two separate physical devices against a real Supabase project.
2. Until then, multiplayer is labelled **Simulated** wherever it appears in the UI and docs.
3. A status table in `README.md` SHALL record, for each capability, one of: Not started, Implemented (local), Verified (Supabase, separate devices).

## 2. Glossary

- **Family**: a private group of players who share battles and leaderboards.
- **Player**: a profile within a family.
- **Battle**: a live multiplayer room of exactly ten multiple-choice questions.
- **Practice session**: a solo, unranked session.
- **Ranked result**: a battle result computed and stored by the server.
- **Simulated multiplayer**: the local mock mode with no network back end.
- **Seed**: a stored value that makes question generation reproducible.

## 3. Functional Requirements

### R1. Family and player profiles

**User story:** As a parent, I want a private family space with a profile for each member.

1. WHEN the app opens, THE system SHALL let a parent sign in (Supabase Auth) or, in mock mode, select a fictional family.
2. THE system SHALL support 1 to 8 profiles per family and battles of 2 to 4 players.
3. THE system SHALL store only display name, avatar from a built-in set, year group, and role (parent or child).
4. THE system SHALL NOT collect photos, location, children's email addresses, or free-text biographies.
5. THE system SHALL deny a user any read or write access to another family's data.
6. THE development data SHALL consist of four fictional profiles (design.md section 10).

### R2. Individual practice

1. WHEN a player starts practice, THE system SHALL let them choose a topic (or mixed) and a difficulty (Easy, Medium, Hard).
2. THE system SHALL present multiple-choice questions with exactly four options and one correct answer.
3. WHEN the player answers, THE system SHALL show immediate feedback, the correct answer, and a short worked explanation.
4. THE system SHALL let the player end a session at any time and show a summary (correct count, time, per-topic accuracy).
5. THE system SHALL keep practice history per player and show progress by topic.
6. Practice SHALL work fully offline and with no back end, using the local maths engine.
7. Practice results SHALL NOT affect ranked leaderboards.

### R3. Question content

1. THE system SHALL generate questions for these topics:
   - Fractions: simplify, compare, add and subtract, multiply, mixed numbers, fraction of an amount.
   - Decimals: place value, add and subtract, multiply and divide by 10, 100, 1000, ordering, rounding.
   - Percentages: percentage of an amount, convert between fractions, decimals and percentages, increase and decrease.
   - HCF: two or three numbers, and simple contexts.
   - LCM: two or three numbers, and simple contexts.
   - Algebra: substitution, simplifying, one-step and two-step equations, nth term of sequences.
   - UK 11+ word problems: multi-step contexts (money, time, measures, ratio-style sharing, and contexts that use the topics above).
2. Every question SHALL have exactly one correct option and three distinct, plausible distractors based on common errors.
3. Every generated question SHALL be verified by an independent second method before use. Failing drafts are discarded and regenerated.
4. THE system SHALL avoid duplicate questions within one battle or practice session.
5. THE system SHALL render notation (fractions, powers) accessibly, with text alternatives.
6. Each question SHALL carry topic, subtopic, difficulty, and an explanation.
7. Generation SHALL be deterministic for a given seed, topic, and difficulty.
8. All user-visible question text SHALL use British English and UK units and currency.

### R4. Real-time multiplayer rooms

1. WHEN a player creates a battle, THE system SHALL create a room with a six-character join code from an unambiguous alphabet, scoped to the family.
2. THE host SHALL choose topic (or mixed) and difficulty.
3. WHILE the room is in the Lobby state, THE system SHALL show joined players in real time. The host SHALL be able to start with 2 to 4 players.
4. WHEN the host starts, THE system SHALL show a three-second synchronised countdown on all devices.
5. EVERY battle SHALL contain exactly ten questions, identical and in the same order for every player, each with four options.
6. THE system SHALL apply a per-question time limit (default 30 seconds, by difficulty).
7. WHEN a player submits, THE system SHALL lock the answer, timestamp it on the server, and show "answered" to others without revealing the choice.
8. WHEN all connected players have answered or the time limit expires, THE system SHALL reveal the correct answer and results, then advance after a short pause.
9. WHEN question ten completes, THE system SHALL show final standings.
10. IF a player disconnects, THEN THE player SHALL be able to rejoin and resume. Missed questions count as incorrect with the full time limit.
11. IF fewer than two players stay connected for 60 seconds, THEN THE battle SHALL end as abandoned and SHALL NOT produce ranked results.
12. THE system SHALL NOT send the correct answer of any question to any client before that question closes.
13. State changes SHALL reach all players within 1 second under normal network conditions.
14. IF the connection drops, THEN THE client SHALL reconnect with backoff and re-sync the full battle state.
15. Answer submission SHALL be idempotent: the first answer per player per question wins.

### R5. Scoring and ranking

1. Primary score: number of correct answers, 0 to 10.
2. Tiebreaker: lower total response time. Unanswered and timed-out questions count as the full time limit.
3. Equal correct count and equal total time SHALL share a rank.
4. Response time SHALL be measured on the server, from the moment the question opened to the receipt of the answer. Client clocks are not trusted.
5. THE system SHALL NOT award speed bonus points. Speed is only a tiebreaker.
6. Final standings SHALL show rank, correct count, total time, and per-question marks.
7. **Ranked results SHALL be computed and stored only by the server (Edge Functions).** Clients SHALL NOT be able to write scores, answers, or standings directly.

### R6. Family leaderboards

1. THE system SHALL provide family leaderboards for this week, this month, and all time.
2. THE leaderboard SHALL show battles played, battles won, accuracy percentage, and average response time.
3. Order: accuracy percentage, then average response time, then battles won.
4. Only completed ranked battles count. Practice and abandoned battles do not.
5. THE system SHALL provide a per-topic view.
6. In mock mode, the leaderboard SHALL be labelled **Simulated data**.

### R7. Progressive Web App

1. THE app SHALL be a genuine PWA: web manifest, maskable icons, service worker with precache of the app shell, installable on iOS, Android, and desktop.
2. THE app SHALL work at 360 px width and up, with touch targets of at least 44 by 44 px.
3. THE app SHALL load offline. Practice SHALL work offline. Battle features SHALL show a clear "connection required" state offline.
4. THE app SHALL meet WCAG 2.2 AA, including keyboard use, focus order, screen-reader labels, and `prefers-reduced-motion`.
5. THE app SHALL score at least 90 for Lighthouse PWA, Accessibility, and Best Practices on a mobile profile.
6. A new app version SHALL NOT reload the page during a battle. It SHALL prompt the user afterward.

### R8. Development without credentials

1. THE frontend and maths engine SHALL run locally with no Supabase credentials and no network.
2. THE system SHALL provide a **local mock multiplayer mode**, selected by `VITE_BACKEND=mock` (default).
3. Mock mode SHALL show a persistent, visible **"SIMULATED MULTIPLAYER"** banner on every battle screen.
4. Mock mode SHALL support: (a) bot players in one tab, and (b) several tabs of the same browser through `BroadcastChannel`.
5. Mock mode SHALL be excluded from production builds, and the production build SHALL fail if `VITE_BACKEND=mock`.
6. THE system SHALL NOT create cloud resources, deploy, or publish automatically. Each requires explicit user approval.

## 4. Non-Functional Requirements

### N1. Security and privacy

1. Authentication SHALL use Supabase Auth. The anon key is public by design. The service-role key SHALL exist only in Edge Function secrets and never in client code, repository, or logs.
2. Row Level Security SHALL be enabled on every table in the exposed schema, default deny, with family-scoped policies.
3. The table holding correct answers (`battle_secrets`) SHALL have RLS enabled and no client policies. Only Edge Functions (service role) can read it.
4. Tables holding battle results, answers, and stats SHALL have no client write policies. Writes go through Edge Functions.
5. All Edge Function input SHALL be validated for type, length, range, and format using allowlists.
6. Edge Functions SHALL verify the caller's JWT, family membership, and battle membership on every call (no IDOR).
7. Edge Functions SHALL rate-limit join attempts and answer submissions per user.
8. Logs SHALL contain identifiers and event types only, never tokens, secrets, or personal data. Authentication failures, authorization denials, and validation rejections SHALL be logged.
9. Error responses SHALL be generic. No stack traces or SQL.
10. Hosting SHALL send HSTS, CSP, X-Content-Type-Options, X-Frame-Options, and Referrer-Policy headers.
11. No credentials appear in source, fixtures, or tests. `.env*` is git-ignored. `.env.example` holds placeholders only.
12. A parent SHALL be able to delete a player and all their data.
13. No analytics or advertising trackers.
14. Question prompts are structured data rendered by React, with no `dangerouslySetInnerHTML`.

### N2. Performance

1. Returning users reach an interactive screen in under 3 seconds on a 4G profile.
2. Initial JavaScript at most 200 KB gzipped, with route-level code splitting.

### N3. Reliability and operability

1. Battle timers SHALL NOT depend on any single client. Advancement is idempotent and callable by any participant (design.md section 7.3).
2. Finished battle detail rows are deleted after 90 days. Aggregated stats persist.

### N4. Quality

1. The maths engine and scoring are pure TypeScript with unit tests and property-based tests.
2. Lint, type-check, and tests run in a pre-commit hook with zero warnings.
3. End-to-end tests cover a four-player battle across separate browser contexts, first against the mock, later against Supabase.
4. RLS and Edge Function authorization tests SHALL prove that cross-family access and direct score writes are rejected.

## 5. Out of Scope (first release)

- Chat and free-text social features.
- Cross-family or public leaderboards.
- School or teacher accounts.
- App store distribution.
- Adaptive learning beyond per-topic accuracy history.
- Automated deployment, GitHub publishing, and any cloud resource creation (require approval, tasks.md phases 8 and 9).

## 6. Open Questions

1. Is a parent-owned account with child profile selection acceptable for v1? A consequence is that any profile on a signed-in device could act as another family member. A per-profile PIN reduces this.
2. Is one Year 5 to 6 content band enough for v1?
3. Does Supabase local development (Docker Desktop) work on this machine, or should the first Supabase tests use a hosted free project?
