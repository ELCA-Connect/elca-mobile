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
npx expo start              # start the dev server (Metro) for the development build
npm run android             # build and install the development build, then start Metro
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
  - `npm run check:reports` — report periods, adherence counts, day marks and wording (`scripts/check-reports.mjs`)
  - `npm run check:icons` — the icon set: names, Tabler paths and licence (`scripts/check-icons.mjs`)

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
- `GET /medication-intakes` needs `medicationId` and has no date filter; `sort=scheduledAt,desc` is accepted. For a day or a report use `GET /elder-profiles/{id}/medication-intakes?from=&to=` (`getElderIntakes`, added 2026-11-16): `from` and `to` are both required, the range is at most 31 days (400 `MEDICATION_INTAKE_RANGE_TOO_LARGE`; `to` before `from` is 400 `MEDICATION_INTAKE_RANGE_INVALID`), the list is always earliest first (`sort` is ignored), `size` up to at least 1000 is accepted, and it keeps the doses of archived medications, PENDING ones included.
- `POST /medication-intakes/{intakeId}/taken` needs JSON `{}` when no fields are set; no body returns 400 `MALFORMED_JSON`. Keep using `markIntakeTaken(id)`, which sends `{}`.
- Measured 2026-11-16: a MISSED intake can be recorded as taken (`takenAt` optional, a future `takenAt` is 400 `PastOrPresent`) or skipped, like PENDING; the response's `resolutionSource` is `FAMILY_MEMBER`. Recording a TAKEN or SKIPPED intake again (taken or skip) returns 409 `MEDICATION_INTAKE_NOT_RESOLVABLE`, which replaced `MEDICATION_INTAKE_NOT_PENDING`. Identify it by `ApiError.code`, not every HTTP 400/409. Do not infer MISSED from the device clock.
- Appointments, measured 2026-10-31: `PUT /appointments/{id}/reminders` with `[]` answers 400 `VALIDATION_FAILED` (`offsetMinutes`, `NotEmpty`); clear the set with `DELETE`, which moves PENDING reminders to CANCELLED rather than deleting them.
- `PUT …/reminders` skips offsets whose reminder time (`appointmentAt` minus offset) is already past and creates the others (measured 2026-11-16; it used to reject the whole request). The form still drops them first so the request matches its "Mốc đã qua" notice.
- `facilityPhone: ""` clears the phone (stored as `null`), like `notes`, `reason` and `doctorName` (measured 2026-11-16). `facilityPhone: null` counts as not sent.
- `GET /appointments` with `status=SCHEDULED` and `sort=appointmentAt,asc|desc` works without `from`/`to`.
- A created appointment's `appointmentAt` comes back in UTC (`…Z`) with seconds kept; convert with `zoneId`.
- `PATCH /appointments/{id}`, `/complete` and `/cancel` work as of 2026-11-16; an unknown id answers 404 `MEDICAL_APPOINTMENT_NOT_FOUND`, and `PATCH` with `{}` answers 400 `MEDICAL_APPOINTMENT_UPDATE_EMPTY`. On a COMPLETED or CANCELLED appointment they answer 409 `MEDICAL_APPOINTMENT_UPDATE_NOT_ALLOWED`, `…_COMPLETION_NOT_ALLOWED` or `…_CANCELLATION_NOT_ALLOWED`, and `PUT …/reminders` answers 409 `APPOINTMENT_REMINDER_MODIFICATION_NOT_ALLOWED`. Moving `appointmentAt` moves the PENDING reminders with it.
- `GET /ai/conversations/{id}` for an archived conversation answers 409 `AI_CONVERSATION_ARCHIVED` (measured 2026-11-04, still so on 2026-11-16), not the conversation with `status: ARCHIVED`. `GET /ai/conversations?status=ARCHIVED` still lists only ACTIVE ones and there is no restore endpoint.
- Medication reminders (notification inbox and push) have Vietnamese `title`/`body` with the medication, dose, time and elder name since 2026-11-16, and the push carries a `notification` part. Appointment reminders were still English on 2026-11-15.
- An error's useful part is the envelope `code` (`ApiError.code`), not the HTTP status alone.

## Code style

- Write code that reads like the file around it: same naming, idiom and comment density. Code and comments are English; text on screen is Vietnamese.
- Keep it minimal. Reuse what exists before writing anything new: components in `src/components/` (`Button`, `TextField`, `ChoiceChips`, `ListCard`/`ListRow`, `StatusPill`, `DoseRow`, `SegmentedControl`, `ConfirmDialog`, `EmptyState`, `ErrorNotice`, `Skeleton`, `Avatar`, `Icon`), hooks in `src/hooks/`, helpers in `src/utils/`. No new dependency for what a few lines can do, no abstraction with one user. A deliberate shortcut with a known limit gets a `ponytail:` comment naming the limit and the upgrade path.
- Icons are Tabler Icons (MIT) drawn by `Icon` (`src/components/icon.tsx`) from `src/components/icon-paths.ts`, which `scripts/icon-paths.mjs` generates. To add one, add a row to that script's table, run `node scripts/icon-paths.mjs`, and add the name to `scripts/check-icons.mjs`. An icon moves only through `Icon`'s `play` / `playOnMount` (tokens in `IconMotion`; the tab bar keeps its own bounce).
- The React Compiler is on: do not add `useMemo` / `useCallback` without a measured reason.
- Forms follow `src/components/elder-form.tsx`: rules in a pure `src/utils/*-form.ts` (validate, build the body, map the backend's 400 field errors), errors under the field, focus on the first invalid field, the button reads "Đang lưu…" while saving, 409 gets a sentence telling the user to reopen.
- Destructive actions ask first with `ConfirmDialog` (themed, can hold a field), not `Alert.alert`.

## Animation (Reanimated)

- Every animation uses `react-native-reanimated` 4 with `react-native-worklets` (SDK 58 versions; add or update them only with `npx expo install react-native-reanimated react-native-worklets`). Never use React Native's own `Animated` API or another animation library. Both are native modules: after a version change, rebuild the development build (`npx expo run:android`).
- **No `babel.config.js`.** `babel-preset-expo` adds the worklets Babel plugin by itself, so the repo has no Babel config. If a config is ever needed for something else, it must keep `presets: ['babel-preset-expo']` and must not add `react-native-worklets/plugin` by hand (it would run twice). Check it with `node -e "console.log(require('./babel.config.js'))"`: the plugins must be module names, not single letters.
- Pick the smallest tool that does the job, following the code already here:
  - A mount or unmount effect: layout animations (`entering` / `exiting`), as in `src/components/enter.tsx` and `src/app/(auth)/welcome.tsx`.
  - A loop or a style that changes with state: CSS animations or transitions in the style (`animationName`, `transitionProperty`), as in `src/components/skeleton.tsx`.
  - A sequence, a spring, a gesture or anything driven by a value: `useSharedValue` + `useAnimatedStyle` (or `useAnimatedProps` for `react-native-svg` shapes) with `withTiming` / `withSpring` / `withSequence` / `withDelay` / `withRepeat`, as in the shake in `src/components/text-field.tsx`.
- **Reduce motion is required.** Layout and `with*` animations get `.reduceMotion(ReduceMotion.System)` / `{ reduceMotion: ReduceMotion.System }`; CSS animations and custom loops are skipped when `useReducedMotion()` is true. Under reduce motion the element shows its final state at once, never a half-finished one.
- Animate `transform` and `opacity`. Do not animate `width`, `height`, `margin` or `top` unless a layout animation does it for you.
- The React Compiler is on: outside worklets, read and write shared values with `.get()` / `.set()` rather than `.value`. Inside a worklet, call JS-side code (React state, navigation) through `scheduleOnRN` from `react-native-worklets`, not by calling it directly. Check the Reanimated 4 docs if an API you remember is missing; it may have moved to `react-native-worklets`.
- Timings come from `docs/design/README.md` ("Tương tác và chuyển động", the Welcome mascot and the tab bar). Keep everyday UI motion short (150–300 ms); the tab bar notch is 500 ms with a light overshoot. A spring needs no fixed duration.
- Check motion on the emulator, also with animations off: `adb shell settings put global transition_animation_scale 0` (Reanimated's `useReducedMotion()` reads this setting on Android; the system "Remove animations" switch sets it too), restart the app, then set it back to `1`. Say in the report if a motion could not be checked on a device.

## Architecture

- Expo SDK 58, React Native 0.88, React 19. Routes live in `src/app/` (Expo Router). `app.json` enables `typedRoutes` and the **React Compiler** (`reactCompiler: true`).
- Path alias: `@/*` → `src/*`, and `@/assets/*` → `assets/*`.
- `src/app/_layout.tsx` is the root. It loads Lexend, calls `restore()` to read the stored session, wraps the app in a React Navigation `ThemeProvider` built from `Colors`, hides the native splash once the fonts and the session are ready, and renders a `Stack` with two `Stack.Protected` groups: the `(auth)` screens when signed out, the `(app)` group when signed in. Guarding `(app)` guards everything inside it, so every signed-in route goes in `src/app/(app)/`; a route outside that folder (only `auth/callback` today) is reachable while signed out.
- `src/app/(app)/_layout.tsx` is the signed-in `Stack`: the `(tabs)` group plus the screens pushed over it (`edit-profile`, `elder/new`, `elder/[id]/…`), which use the stack's own header. Set a new screen's title there. `src/app/(app)/(tabs)/_layout.tsx` renders `AppTabs`; the tab bar is a component (`src/components/app-tabs`). It has five tabs (Trang chủ, Lịch trình, Chăm sóc, Báo cáo, Hồ sơ), which is the most Android's native tab bar takes. Home, Schedule and Reports wrap their content in `ElderTab`, which shows the elder switcher header and hands the tab the elder picked there (store: `src/services/elders.ts`, hook `useElders()`). Tabs without a backend yet render `EmptyState`.
- Roles: every elder profile carries `currentUserRole` (OWNER, EDITOR, VIEWER). Use `canEdit(role)` from `src/services/api.ts`; a viewer sees no edit, record or delete buttons at all (hidden, not disabled), and an edit route opened by a viewer redirects to the matching detail screen.
- Auth is Keycloak (realm `elca`, public client `elca-mobile`), following `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`. `src/services/session.ts` owns the session: Authorization Code + PKCE through the system browser (`expo-auth-session`), then `POST /api/v1/users/me/bootstrap`, refresh and sign-out. It is an external store read with `useSignedIn()` (`src/hooks/use-session.ts`). Only the refresh token is persisted (`src/services/token-store.ts`, `expo-secure-store`); the access token stays in memory. There are no password fields in the app: login, registration and Google all open Keycloak.
- Call the backend through `api()` in `src/services/api.ts`, which also holds a typed function per endpoint. Paged lists use `usePagedList` (`src/hooks/use-paged-list.ts`, logic in `src/utils/pager.ts`). The rules (bearer header, one refresh on 401, no refresh on 403, envelope and `ApiError`) are pure functions in `src/utils/api-request.ts`. Take request and response shapes from the backend's Swagger; the latest snapshot is `docs/design/api/openapi-2026-11-16.json`. `POST` / `PATCH /elder-profiles` and `POST /ai/chat` take `multipart/form-data`: build a `FormData` and never set the `Content-Type` header yourself, so the boundary is added.
- The redirect URI depends on where the app runs, and Keycloak only accepts the ones registered on the client: `elca://auth/callback` in a development or production build, `exp://<dev machine IP>:8081/--/auth/callback` in Expo Go (a development-only entry that the backend team adds and removes). `src/app/+native-intent.tsx` keeps the router from navigating to the redirect URL on Android.
- Firebase messaging (`@react-native-firebase`) is native: run a development build, not Expo Go. Push is Android only; an iOS build or prebuild fails until `ios.googleServicesFile` (GoogleService-Info.plist from the Firebase project) is added.
- **No web build.** The app targets Android (and iOS later); `react-native-web`, `react-dom` and every `.web.*` file were removed on 2026-11-01. Do not add web-only code paths or `Platform.OS === 'web'` branches.
- **Theming:** colors and fonts are defined in `src/constants/theme.ts` and read through `src/hooks/use-theme.ts`. UI is built on `themed-text` / `themed-view`, so avoid hard-coded colors.
- `userInterfaceStyle` is `automatic`, so every screen must work in light and dark.

## Design

The UI comes from the Stitch project **"Hệ thống ELCA"** (mobile, light mode). `docs/design/` holds everything needed to build from it without Stitch access: `artboards/*.dc.html` (one screen per file, every size and color inline), `prototype.html` (open in a browser to click through), and `README.md` (token table, `ThemedText` type map, which component to reuse, per-screen spec, shared states, accessibility). Read the screen's artboard and its README section before building it, and do not invent layouts. Artboards are HTML/CSS: translate them to React Native (no CSS Grid, `clamp()` or copied markup) on top of `themed-text` / `themed-view`.

- **Domain:** family members following the health of an elderly relative: medications, appointments, alerts (falls, SOS), reports.
- **Tokens** (already in `src/constants/theme.ts`, light values shown): background `#F4FAF9`; cards `#FFFFFF` with a 1px border `rgba(42,157,143,0.12)`; text navy `#001b3c`, never pure black; primary teal `#00685d`, secondary `#2b6485`; success `#2F9464`, warning `#C96A22` (darker than Stitch's `#52B788` / `#F4A261` so status graphics reach 3:1), emergency `#E63946`. Radius: inputs 8, buttons 12, cards 16. Horizontal padding 16, touch target 44; the auth screens use 24 (`Spacing.four`).
- **Typography:** Lexend only, numbers and metrics included. Stitch names Outfit, which has no Vietnamese glyphs; read it as Lexend. Never Geist Mono, Inter, Roboto or serifs.
- **Rules that change implementation:**
  - Emergency red is only for SOS, falls and abnormal vitals, never for decoration. A missed dose, an allergy or a low battery uses warning.
  - The SOS button is a circle of at least 72px with a pulse ring.
  - Elderly screens have at most 3 tabs, 32px icons with text labels, a 56px touch target, body ≥ 18px and line height 1.8.
  - Loading is a skeleton, never a spinner. Empty states are a teal outline icon, one sentence and a call to action.
  - Layouts use flex zones with no overlapping elements. Shadows are wide, navy-tinted and faint (`rgba(29,53,87,0.06)`, via `cardShadow()`).
  - Motion follows "Animation (Reanimated)" above and respects reduce motion.

## Visual verification (Android emulator)

Screens are checked on an Android emulator running the development build, driven from the shell with `adb`.

1. Start an emulator (Android Studio, an image **with Google Play** so Firebase messaging works) and check it with `adb devices`.
2. The first time, and after any native change (a new native package, `app.json` plugins or permissions): `npx expo prebuild --clean --platform android`, then `npx expo run:android --device <emulator>`. If the build stops at CMake/NDK errors, point `ANDROID_HOME` / `ANDROID_SDK_ROOT` at an SDK that has a complete NDK. Never edit `android/` by hand.
3. Afterwards only Metro is needed: `npx expo start` (port 8081), then `adb reverse tcp:8081 tcp:8081` and open the app. Press `r` in Metro, or send `adb shell input keyevent 46 46`, to reload the JS.
4. Drive and read it:
   - `adb exec-out uiautomator dump /dev/tty` lists text, `content-desc` (accessibility labels) and bounds: cheap, prefer it over screenshots.
   - `adb shell input tap X Y`, `adb shell input text "..."` (ASCII only), `adb shell input keyevent 4` (back).
   - `adb exec-out screencap -p > shot.png` captures the screen for comparing against the artboard.
   - `adb logcat -d ReactNativeJS:V AndroidRuntime:E *:S` shows JS logs, errors and crashes.
   - Dark mode: `adb shell "cmd uimode night yes"`, and `no` to restore it afterwards.
5. Check each changed screen in light and dark. The emulator's width is close to the artboards' 390 px; say so when a layout depends on width.
6. Every screen past Welcome needs a signed-in session against the real backend. Signing in happens in the Keycloak page; never type a password yourself. Ask the user to sign in on the emulator, then continue. The session survives reloads (the refresh token is in SecureStore).
7. Data you create to test (a profile, a medication, a schedule) is named "Kiểm thử …" and archived when you are done. Never change or archive the user's own data.

If your agent runs in a sandbox (Codex does), `npm`, `adb` and calls to the backend need network access: ask for it when a command is blocked, and do not report the check as passed. Quote paths that contain parentheses, such as `"src/app/(app)/(tabs)/schedule.tsx"`, in the shell.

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
