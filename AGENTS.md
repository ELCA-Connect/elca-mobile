This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

This file is the shared guide for every coding agent (Claude Code, Codex, Cursor, Gemini, Copilot and others). `CLAUDE.md` includes it and only adds what is specific to Claude Code (skills, Stitch MCP). If your tool does not read `CLAUDE.md`, everything you need to work here is below.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

The package manager is **npm** (`package-lock.json`), so use `npx`, not `bunx`.

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server (npm start shows all targets)
npm run web                 # dev server for one platform: web | ios | android
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

- There is **no test runner** (Jest is not installed). Logic that can be checked lives in pure files under `src/utils/` with a plain Node script each, run through npm:
  - `npm run check:api` — API request rules (`scripts/check-api-request.mjs`)
  - `npm run check:format` — name, age, date and time helpers (`scripts/check-format.mjs`)
  - `npm run check:profile-form` — personal-details form rules (`scripts/check-profile-form.mjs`)
  - `npm run check:elder-form` — elder profile, invite and member form rules (`scripts/check-elder-form.mjs`)
  - `npm run check:medication-form` — medication and dose schedule form rules (`scripts/check-medication-form.mjs`)
  - `npm run check:intakes` — today's doses and dose wording (`scripts/check-intakes.mjs`)
  - `npm run check:pager` — paged lists (`scripts/check-pager.mjs`)
  - `npm run check:avatar` — elder profile photo rules (`scripts/check-avatar.mjs`)
  - `npm run check:appointments` — appointment cards, reminder rows and the appointment form (`scripts/check-appointments.mjs`)
  - `npm run check:notifications` — inbox grouping, badge, filters and where a notification opens (`scripts/check-notifications.mjs`)

  They import the `.ts` source directly, so they need Node 22.18 or later (the repo is developed on 24). A file such a script imports must stay pure: no React Native imports and no runtime `@/` imports (`import type` is fine, Node strips it), and no imports of other `.ts` files, because `tsc` here refuses `.ts` import paths.
- `npm run reset-project` moves the starter code to `app-example/` and blanks `src/app`. Never run it.
- Config comes from `.env` (not committed; copy `.env.example`). The `EXPO_PUBLIC_*` values are read in `src/constants/env.ts` and inlined into the bundle, so never put a secret there.
- After adding or renaming a route, run the dev server once so Expo regenerates `.expo/types/router.d.ts`; until then `tsc` reports the typed route as unknown.

Run lint, typecheck and the check scripts before declaring any task done.

## Git workflow

- **Never run `git commit` or `git push` unless the user explicitly asks for it in that conversation.** The user commits by hand. This holds for sub-agents and for any tool or plan step that says "commit": skip that step and say so.
- When a piece of work is done, leave the changes uncommitted and end with a suggested commit message in a fenced `text` block. Say which files belong in it; if the working tree holds unrelated changes, propose one message per logical commit with the paths for each.
- Message format (Conventional Commits, English, imperative, no trailing period):
  - Subject: `<type>(<scope>): <summary>`, 72 characters or fewer. Scope is optional.
  - Types: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `build`.
  - Scopes seen in this repo: `auth`, `theme`, `nav`, `assets`, `docs`, `profile`, `medications`.
  - Body (optional, only when the why is not obvious): wrap at about 72 characters and explain the reason, not the diff.
  - No `Co-Authored-By` line unless the user asks for one.
- Example:

  ```text
  feat(auth): add sign-in screen with mock service

  Form validates on submit and focuses the first invalid field. Requests go
  through src/services/auth.ts until the real API exists.
  ```

## Working from a plan

Feature work is planned before it is built. Plans live in `docs/superpowers/plans/` (one file per epic, e.g. `2026-10-24-medications.md`). There is no backlog file: what to build comes from the backend's handoff documents in `docs/`, which are the source of truth for scope and flows:

- `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`: sign-in, bootstrap, users and elder profiles.
- `docs/ELCA_Frontend_Medication_Appointment_Notification_Guide.docx`: medications, schedules, intakes, appointments, reminders, notification inbox, push (Firebase).
- `docs/ELCA_Media_AI_Chatbot_Frontend_Handoff.docx`: avatar upload, AI chatbot and conversations.

Field names and endpoints follow the Swagger snapshot (the documents say so themselves); where a document and the running backend disagree, follow "Backend behavior found while building" below and report it. Older plans cite task ids (T-0xx, BR-xx, BE-xx) from the removed backlog; read them as history.

A plan may be written by one agent and carried out by another, so:

1. Read the whole plan, this file, and every file the plan's "Bản đồ file" table names, before changing anything. The plan's "Quyết định đã chốt" are settled: follow them, do not re-decide.
2. Work **one task at a time, in order**. Tasks are ordered so routes exist before anything links to them; skipping ahead breaks `tsc`.
3. Tick each step (`- [ ]` → `- [x]`) in the plan file as you finish it.
4. Where a step says "write the check first", run it and see it fail before writing the code.
5. If the plan contradicts the code, the Swagger or `docs/design/`, stop and report the conflict instead of guessing. If a step is impossible as written, do the nearest thing that meets its acceptance criteria and say what you changed.
6. At the end of each task, run that task's "Kiểm tra" commands, then **stop** and report: what changed (paths), the command output (pass/fail), what you could not verify (e.g. no backend login, native-only behavior), and the task's suggested commit message. Do not commit. Start the next task only when the user says so, unless they asked you to run the whole plan.
7. Note anything the backend must answer under the plan's "Việc cần hỏi backend", with what you observed.
8. Talk to the user in Vietnamese. Code, comments and commit messages stay in English.

## Working rules

Claude Code gets these from skills listed in `CLAUDE.md`. Every other agent (Codex included) follows them from here.

- **Evidence before "done".** Say that something passes, works or is fixed only after running the command or the check in this session, and put the result in the report. When a check cannot run (no network, no backend login, native-only behavior), say which one and why instead of skipping it quietly.
- **Ask, do not invent.** A screen, field, label or rule that is in neither the plan, the handoff documents in `docs/`, `docs/design/` nor the Swagger snapshot is a question for the user. Agents without Stitch access treat `docs/design/artboards/` as the whole design: if the screen you need is not there, stop and ask.
- **A new screen or component that no plan covers** gets a short proposal first (what it shows; its loading, empty, error and no-permission states; which existing components it reuses), and the user's go-ahead before any code.
- **Minimal first.** Stop at the first of these that works: the change is not needed; the codebase already has it; the platform or an installed package does it; the smallest code that works. Fix a bug in the function every caller goes through, not in the one caller the report names.
- **Tokens** live only in `src/constants/theme.ts`, layered primitive → semantic → component. A new color, size or radius goes there first; a screen never uses a raw hex value or a one-off number for these.
- **Not for this app:** shadcn, Tailwind, web CSS libraries or any web-only UI kit. Every screen is React Native on `themed-text` / `themed-view`.
- **Finish review of a built screen**, before reporting it done:
  - It matches its artboard at 390 px, in light and dark.
  - Every state is there: loading (skeleton), empty, error with "Thử lại", no permission (buttons hidden), long names wrapping.
  - Icon-only buttons have an `accessibilityLabel`; chips are `radio` or `checkbox` with `accessibilityState.checked`; touch targets are at least 44 px; an alert has `accessibilityRole="alert"`; animation stops under "reduce motion".
  - Vietnamese text has correct diacritics and reads like the rest of the app.

## Backend behavior found while building

The Swagger and the handoff documents do not say these yet, or say otherwise. Keep following them until the backend changes.

- `POST` / `PATCH /elder-profiles`: the JSON goes in a part named `data` that carries its own `application/json` type (`multipart()` in `src/services/api.ts`). The backend's handoff document says `request`; that is wrong.
- `GET /appointments`: when you send `from`, send `to` as well. With `from` alone the backend answers 400 `MEDICAL_APPOINTMENT_DATE_RANGE_INVALID`.
- Medication schedules take and return `scheduledTime` as `HH:mm`.
- A medication with `strengthValue` needs `strengthUnit`; without it the backend answers 400 `MEDICATION_STRENGTH_UNIT_REQUIRED` with no field error.
- `GET /medication-intakes` needs `medicationId` and has no date filter (BE-01); `sort=scheduledAt,desc` is accepted.
- `POST /medication-intakes/{intakeId}/taken` needs JSON `{}` when no fields are set; no body returns 400 `MALFORMED_JSON`. Keep using `markIntakeTaken(id)`, which sends `{}`.
- Recording an already taken intake returns 409 `MEDICATION_INTAKE_NOT_PENDING` (both taken again and skip). Identify that code by `ApiError.code`, not every HTTP 400/409.
- Real-backend checks on 2026-10-30 also found both taken and skip on MISSED return the same 409 `MEDICATION_INTAKE_NOT_PENDING`; the dose remains MISSED with source SYSTEM (BE-10). This code does not prove another member recorded it. PENDING taken with `{}` and skip with or without notes returned 200. Keep T-051/T-052 waiting for backend until MISSED recording and its error contract are resolved; do not infer MISSED from the device clock.
- Appointments, measured 2026-10-31: `PUT /appointments/{id}/reminders` with `[]` answers 400 `VALIDATION_FAILED` (`offsetMinutes`, `NotEmpty`); clear the set with `DELETE`, which moves PENDING reminders to CANCELLED rather than deleting them.
- `PUT …/reminders` with any offset whose reminder time (`appointmentAt` minus offset) is already past rejects the whole request with 400 `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE` (`errors: []`) and creates nothing. Drop past offsets before sending.
- `facilityPhone: ""` is rejected with 400 `Pattern` on both `POST` and `PATCH`, so a saved phone cannot be cleared; `notes`, `reason` and `doctorName` as `""` are accepted and stored as `null`.
- `GET /appointments` with `status=SCHEDULED` and `sort=appointmentAt,asc|desc` works without `from`/`to`.
- A created appointment's `appointmentAt` comes back in UTC (`…Z`) with seconds kept; convert with `zoneId`.
- Every `PATCH /appointments/{id}`, `/complete` and `/cancel` answers 500 `INTERNAL_SERVER_ERROR` as of 2026-10-31, even for an unknown id (`GET` answers 404). Validation still runs first (a bad body gets 400). Edit, complete and cancel are coded from the Swagger and unverified end to end; the "no longer SCHEDULED" error code and whether a changed time moves PENDING reminders are still unmeasured.
- An error's useful part is the envelope `code` (`ApiError.code`), not the HTTP status alone.

## Code style

- Write code that reads like the file around it: same naming, idiom and comment density. Code and comments are English; text on screen is Vietnamese.
- Keep it minimal. Reuse what exists before writing anything new: components in `src/components/` (`Button`, `TextField`, `ChoiceChips`, `ListCard`/`ListRow`, `StatusPill`, `DoseRow`, `SegmentedControl`, `ConfirmDialog`, `EmptyState`, `ErrorNotice`, `Skeleton`, `Avatar`), hooks in `src/hooks/`, helpers in `src/utils/`. No new dependency for what a few lines can do, no abstraction with one user. A deliberate shortcut with a known limit gets a `ponytail:` comment naming the limit and the upgrade path.
- The React Compiler is on: do not add `useMemo` / `useCallback` without a measured reason.
- Forms follow `src/components/elder-form.tsx`: rules in a pure `src/utils/*-form.ts` (validate, build the body, map the backend's 400 field errors), errors under the field, focus on the first invalid field, the button reads "Đang lưu…" while saving, 409 gets a sentence telling the user to reopen.
- Destructive actions ask first with `ConfirmDialog` (`Alert.alert` does nothing on web).

## Architecture

- Expo SDK 58, React Native 0.88, React 19. Routes live in `src/app/` (Expo Router). `app.json` enables `typedRoutes` and the **React Compiler** (`reactCompiler: true`).
- Path alias: `@/*` → `src/*`, and `@/assets/*` → `assets/*`.
- `src/app/_layout.tsx` is the root. It loads Lexend, calls `restore()` to read the stored session, wraps the app in a React Navigation `ThemeProvider` built from `Colors`, hides the native splash once the fonts and the session are ready, and renders a `Stack` with two `Stack.Protected` groups: the `(auth)` screens when signed out, the `(app)` group when signed in. Guarding `(app)` guards everything inside it, so every signed-in route goes in `src/app/(app)/`; a route outside that folder (only `auth/callback` today) is reachable while signed out.
- `src/app/(app)/_layout.tsx` is the signed-in `Stack`: the `(tabs)` group plus the screens pushed over it (`edit-profile`, `elder/new`, `elder/[id]/…`), which use the stack's own header. Set a new screen's title there. `src/app/(app)/(tabs)/_layout.tsx` renders `AppTabs`; the tab bar is a component (`src/components/app-tabs`). It has five tabs (Trang chủ, Lịch trình, Chăm sóc, Báo cáo, Hồ sơ), which is the most Android's native tab bar takes. Home, Schedule and Reports wrap their content in `ElderTab`, which shows the elder switcher header and hands the tab the elder picked there (store: `src/services/elders.ts`, hook `useElders()`). Tabs without a backend yet render `EmptyState`.
- Roles: every elder profile carries `currentUserRole` (OWNER, EDITOR, VIEWER). Use `canEdit(role)` from `src/services/api.ts`; a viewer sees no edit, record or delete buttons at all (hidden, not disabled), and an edit route opened by a viewer redirects to the matching detail screen.
- Auth is Keycloak (realm `elca`, public client `elca-mobile`), following `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`. `src/services/session.ts` owns the session: Authorization Code + PKCE through the system browser (`expo-auth-session`), then `POST /api/v1/users/me/bootstrap`, refresh and sign-out. It is an external store read with `useSignedIn()` (`src/hooks/use-session.ts`). Only the refresh token is persisted (`src/services/token-store.ts`, `expo-secure-store`); the access token stays in memory. There are no password fields in the app: login, registration and Google all open Keycloak.
- Call the backend through `api()` in `src/services/api.ts`, which also holds a typed function per endpoint. Paged lists use `usePagedList` (`src/hooks/use-paged-list.ts`, logic in `src/utils/pager.ts`). The rules (bearer header, one refresh on 401, no refresh on 403, envelope and `ApiError`) are pure functions in `src/utils/api-request.ts`. Take request and response shapes from the backend's Swagger; the latest snapshot is `docs/design/api/openapi-2026-10-30.json`. `POST` / `PATCH /elder-profiles` and `POST /ai/chat` take `multipart/form-data`: build a `FormData` and never set the `Content-Type` header yourself, so the boundary is added.
- The redirect URI depends on where the app runs, and Keycloak only accepts the ones registered on the client: `elca://auth/callback` in a development or production build, `exp://<dev machine IP>:8081/--/auth/callback` in Expo Go, `http://localhost:8081/auth/callback` on web. The last two are development-only entries that the backend team adds and removes. On web the sign-in popup lands on `src/app/auth/callback.tsx`, the refresh token lives in memory only (a reload signs out), and the backend must allow the `http://localhost:8081` origin (CORS). `src/app/+native-intent.tsx` keeps the router from navigating to the redirect URL on Android.
- Firebase messaging (`@react-native-firebase`) is native: run a development build, not Expo Go. Push is Android only; an iOS build or prebuild fails until `ios.googleServicesFile` (GoogleService-Info.plist from the Firebase project) is added.
- **Platform split by file suffix:** `app-tabs.tsx` / `app-tabs.web.tsx`, `token-store.ts` / `token-store.web.ts`, `use-color-scheme.ts` / `use-color-scheme.web.ts`. When changing one variant, check whether its sibling needs the same change. Metro and TypeScript resolve the `.web` file only on web.
- **Theming:** colors and fonts are defined in `src/constants/theme.ts` and read through `src/hooks/use-theme.ts`. UI is built on `themed-text` / `themed-view`, so avoid hard-coded colors. `src/global.css` only defines web font CSS variables.
- `userInterfaceStyle` is `automatic`, so every screen must work in light and dark.
- `app.json` sets `web.output: "static"`. Expo generates no HTML for routes behind `Stack.Protected`, and every route here is protected, so switch to `"single"` before exporting the web build. The dev server is not affected.

## Design

The UI comes from the Stitch project **"Hệ thống ELCA"** (mobile, light mode). `docs/design/` holds everything needed to build from it without Stitch access: `artboards/*.dc.html` (one screen per file, every size and color inline), `prototype.html` (open in a browser to click through), and `README.md` (token table, `ThemedText` type map, which component to reuse, per-screen spec, shared states, accessibility). Read the screen's artboard and its README section before building it, and do not invent layouts. Artboards are HTML/CSS: translate them to React Native (no CSS Grid, `clamp()` or copied markup) on top of `themed-text` / `themed-view`.

- **Domain:** family members following the health of an elderly relative: medications, appointments, alerts (falls, SOS), reports.
- **Tokens** (already in `src/constants/theme.ts`, light values shown): background `#F4FAF9`; cards `#FFFFFF` with a 1px border `rgba(42,157,143,0.12)`; text navy `#001b3c`, never pure black; primary teal `#00685d`, secondary `#2b6485`; success `#52B788`, warning `#F4A261`, emergency `#E63946`. Radius: inputs 8, buttons 12, cards 16. Horizontal padding 16, touch target 44; the auth screens use 24 (`Spacing.four`).
- **Typography:** Lexend only, numbers and metrics included. Stitch names Outfit, which has no Vietnamese glyphs; read it as Lexend. Never Geist Mono, Inter, Roboto or serifs.
- **Rules that change implementation:**
  - Emergency red is only for SOS, falls and abnormal vitals, never for decoration. A missed dose, an allergy or a low battery uses warning.
  - The SOS button is a circle of at least 72px with a pulse ring.
  - Elderly screens have at most 3 tabs, 32px icons with text labels, a 56px touch target, body ≥ 18px and line height 1.8.
  - Loading is a skeleton, never a spinner. Empty states are a teal outline icon, one sentence and a call to action.
  - Layouts use flex zones with no overlapping elements. Shadows are wide, navy-tinted and faint (`rgba(29,53,87,0.06)`, via `cardShadow()`).

## Visual verification (Playwright CLI)

`playwright-cli` (`@playwright/cli`, installed globally) drives a real browser from the shell. It runs on the **web build only** (react-native-web), so it checks layout, theme and navigation but not native-only behavior. Verify those on a device or emulator, or say they were not verified.

1. Start the web target in the background: `npm run web`. Expo prints the URL, usually `http://localhost:8081`.
2. Drive it:
   - `playwright-cli open http://localhost:8081` opens the page. Add `--headed` to watch.
   - `playwright-cli snapshot` returns element refs (cheap, prefer it over screenshots).
   - `playwright-cli click <ref>` and `playwright-cli type "text"` interact with elements.
   - `playwright-cli screenshot` captures the page for comparing against the artboard.
   - `playwright-cli close` ends the session. `playwright-cli list` and `-s=<name>` manage multiple sessions.
3. Check each changed screen in light and dark and at a mobile width (~390px, the width of the artboards).
4. Every screen past Welcome needs a signed-in session against the real backend. Signing in happens in the Keycloak page; never type a password yourself. Ask the user to sign in in the opened browser (`--headed`), then continue.
5. On web the session lives in memory: reloading the page or opening a URL directly signs out. Once signed in, move between screens by clicking inside the app.
6. Data you create to test (a profile, a medication, a schedule) is named "Kiểm thử …" and archived when you are done. Never change or archive the user's own data.

If your agent runs in a sandbox (Codex does), `npm`, `playwright-cli` and calls to the backend need network access: ask for it when a command is blocked, and do not report the check as passed. Quote paths that contain parentheses, such as `"src/app/(app)/(tabs)/schedule.tsx"`, in the shell.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `npx eas-cli@latest <command>`; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
