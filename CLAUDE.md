# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md holds the Expo rules, the command list (`expo install`, `expo lint`, `tsc --noEmit`, `expo-doctor`) and the docs-first policy. Everything below is repo-specific and does not repeat it.

## Commands

- Package manager is **npm** (`package-lock.json`), so use `npx`, not `bunx`.
- `npm run web | ios | android` start the dev server for one platform. `npm start` shows all targets.
- There is **no test runner configured**. Jest is not installed, so there is no single-test command until it is added.
- `npm run reset-project` moves the starter code to `app-example/` and blanks `src/app`. Do not run it casually.
- `npm run check:api` runs the API request checks (`scripts/check-api-request.mjs`) `npm run check:format` runs the name and age helpers' checks (`scripts/check-format.mjs`), `npm run check:profile-form` runs the personal-details form rules' checks (`scripts/check-profile-form.mjs`), `npm run check:elder-form` runs the elder profile and invite form rules' checks (`scripts/check-elder-form.mjs`), and `npm run check:pager` runs the paged-list checks (`scripts/check-pager.mjs`). They are plain Node scripts that import the `.ts` source directly, so they need Node 22.18 or later (24 is what the repo is developed on). There is no test runner.
- Config comes from `.env` (not committed; copy `.env.example`). The four `EXPO_PUBLIC_*` values are read in `src/constants/env.ts`. They are inlined into the bundle, so never put a secret there.

## Git workflow

- **Never run `git commit` or `git push` unless the user explicitly asks for it in that conversation.** The user commits by hand. This applies to subagents too: do not tell a subagent to commit, and do not apply a skill's "commit" step on your own (override it and say so).
- When a piece of work is done, leave the changes uncommitted and end with a suggested commit message in a fenced `text` block, so the user can copy it. Say which files belong in the commit; if the working tree holds unrelated changes, propose one message per logical commit and list the paths for each.
- Message format (Conventional Commits, English, imperative, no trailing period):
  - Subject: `<type>(<scope>): <summary>`, 72 characters or fewer. Scope is optional.
  - Types: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `build`.
  - Scopes seen in this repo: `auth`, `theme`, `nav`, `assets`, `docs`.
  - Body (optional, only when the why is not obvious): wrap at about 72 characters and explain the reason, not the diff.
  - No `Co-Authored-By` line unless the user asks for one.
- Example:

  ```text
  feat(auth): add sign-in screen with mock service

  Form validates on submit and focuses the first invalid field. Requests go
  through src/services/auth.ts until the real API exists.
  ```

## Architecture

- Expo SDK 57, React Native 0.86, React 19. Routes live in `src/app/` (Expo Router). `app.json` enables `typedRoutes` and the **React Compiler** (`reactCompiler: true`), so avoid manual `useMemo`/`useCallback` unless there is a measured reason.
- Path alias: `@/*` → `src/*`, and `@/assets/*` → `assets/*`.
- `src/app/_layout.tsx` is the root. It loads Lexend, calls `restore()` to read the stored session, wraps the app in a React Navigation `ThemeProvider` built from `Colors`, hides the native splash once the fonts and the session are ready, and renders a `Stack` with two `Stack.Protected` groups: the `(auth)` screens when signed out, the `(app)` group when signed in. Guarding `(app)` guards everything inside it, so every signed-in route goes in `src/app/(app)/`; a route outside that folder (only `auth/callback` today) is reachable while signed out.
- `src/app/(app)/_layout.tsx` is the signed-in `Stack`: the `(tabs)` group plus the screens pushed over it (`edit-profile`, `elder/new`, `elder/[id]/edit`, `elder/[id]/invite`), which use the stack's own header. Set a new screen's title there. `src/app/(app)/(tabs)/_layout.tsx` renders `AppTabs`; the tab bar is a component (`src/components/app-tabs`). It has five tabs (Trang chủ, Lịch trình, Chăm sóc, Báo cáo, Hồ sơ), which is the most Android's native tab bar takes. Home, Schedule and Reports wrap their content in `ElderTab`, which shows the elder switcher header and hands the tab the elder picked there (store: `src/services/elders.ts`, hook `useElders()`). Tabs without a backend yet render `EmptyState`.
- Auth is Keycloak (realm `elca`, public client `elca-mobile`), following `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`. `src/services/session.ts` owns the session: Authorization Code + PKCE through the system browser (`expo-auth-session`), then `POST /api/v1/users/me/bootstrap`, refresh and sign-out. It is an external store read with `useSignedIn()` (`src/hooks/use-session.ts`). Only the refresh token is persisted (`src/services/token-store.ts`, `expo-secure-store`); the access token stays in memory. There are no password fields in the app: login, registration and Google all open Keycloak.
- Call the backend through `api()` in `src/services/api.ts`, which also holds a typed function per endpoint. Paged lists use `usePagedList` (`src/hooks/use-paged-list.ts`, logic in `src/utils/pager.ts`). The rules (bearer header, one refresh on 401, no refresh on 403, envelope and `ApiError`) are pure functions in `src/utils/api-request.ts`. Take request and response shapes from the backend's Swagger.
- The redirect URI depends on where the app runs, and Keycloak only accepts the ones registered on the client: `elca://auth/callback` in a development or production build, `exp://<dev machine IP>:8081/--/auth/callback` in Expo Go, `http://localhost:8081/auth/callback` on web. The last two are development-only entries that the backend team adds and removes. On web the sign-in popup lands on `src/app/auth/callback.tsx`, the refresh token lives in memory only (a reload signs out), and the backend must allow the `http://localhost:8081` origin (CORS). `src/app/+native-intent.tsx` keeps the router from navigating to the redirect URL on Android.
- **Platform split by file suffix:** `app-tabs.tsx` / `app-tabs.web.tsx`, `token-store.ts` / `token-store.web.ts`, `use-color-scheme.ts` / `use-color-scheme.web.ts`. When changing one variant, check whether its sibling needs the same change. Metro and TypeScript resolve the `.web` file only on web.
- **Theming:** colors and fonts are defined in `src/constants/theme.ts` and read through `src/hooks/use-theme.ts`. UI is built on `themed-text` / `themed-view`, so avoid hard-coded colors. `src/global.css` only defines web font CSS variables.
- `userInterfaceStyle` is `automatic`, so every screen must work in light and dark.
- `app.json` sets `web.output: "static"`. Expo generates no HTML for routes behind `Stack.Protected`, and every route here is protected, so switch to `"single"` before exporting the web build. The dev server is not affected.

## Visual verification (Playwright CLI)

`playwright-cli` (`@playwright/cli`, installed globally) drives a real browser from the shell. It runs on the **web build only** (react-native-web), so it checks layout, theme and navigation but not native-only behavior. Verify those on a device or emulator.

1. Start the web target in the background: `npm run web`. Expo prints the URL, usually `http://localhost:8081`.
2. Drive it:
   - `playwright-cli open http://localhost:8081` opens the page. Add `--headed` to watch.
   - `playwright-cli snapshot` returns element refs (cheap, prefer it over screenshots).
   - `playwright-cli click <ref>` and `playwright-cli type "text"` interact with elements.
   - `playwright-cli screenshot` captures the page for comparing against the Stitch screen.
   - `playwright-cli close` ends the session. `playwright-cli list` and `-s=<name>` manage multiple sessions.
3. Check each changed screen in light and dark (`userInterfaceStyle` is `automatic`) and at a mobile width (~390px, the width of the Stitch screens).

## Project: Hệ thống ELCA (Stitch)

This repo implements the mobile app designed in the Stitch project **"Hệ thống ELCA"** (`projects/508311047530453086`, mobile, light mode). Treat that project as the source of truth for UI. Use the Stitch MCP (`get_project`, `list_screens`, `get_screen`) to read screens before building them, and do not invent layouts.

- **Domain:** family and elderly health care. Screens include "Trang chủ - ELCA Connect (Family)", health metrics, caregiver views and SOS. The Stitch project holds many screens and most are hidden, so list them rather than guessing.
- **Design system:** "Clinic Warmth", asset `assets/5b1af7239e13494188b2297d98189d6e` (v2). Pass this id as `designSystem` when generating or editing screens. Port its tokens into `src/constants/theme.ts`.
- **Tokens to mirror:**
  - Background `mint-canvas` `#F4FAF9`; cards `#FFFFFF` with a 1px whisper border `rgba(42,157,143,0.12)`; text deep navy `#001b3c`, with no pure black.
  - Primary teal `#00685d` (seed `#2a9d8f`), secondary `#2b6485`; success `#52B788`, warning `#F4A261`, emergency `#E63946`.
  - Radius: inputs 8, buttons 12, cards 16. Spacing: horizontal padding 16, touch target 44. The auth screens use 24 (`Spacing.four`, the Stitch `gutter` token).
- **Typography:** Lexend only, for numbers and metrics too. The Stitch design system v2 names Outfit, but Outfit has no Vietnamese glyphs (ơ, ư, ệ, ừ and most accented letters fall back to another face), so the app uses Lexend; read "Outfit" in Stitch output as Lexend. v2 still bans Geist Mono, Inter, Roboto and serifs. Elderly screens use body ≥ 18px and line height 1.8.
- **Rules that change implementation:**
  - Emergency red is only for SOS, falls and abnormal vitals, never for decoration.
  - The SOS button is a circle of at least 72px with a pulse ring.
  - Elderly screens have at most 3 tabs, 32px icons and text labels. Touch target is 56px.
  - Loading uses skeleton shimmer, not spinners. Empty states use a teal outline icon plus a CTA.
  - Layouts use flex and grid zones with no overlapping elements. Shadows are wide, navy-tinted and low-opacity (`rgba(29,53,87,0.06)`).
- **Open conflict:** the project-level theme (`get_project`) still lists Geist Mono for metric labels and the design system asset v2 lists Outfit. Follow v2 with Lexend in place of Outfit unless told otherwise.
- Stitch output is HTML/CSS design, not React Native. Translate it to RN components (no CSS Grid, `box-shadow` or `clamp()`) and reuse `themed-text` / `themed-view` instead of copying markup.

## Skills

Use these skills for frontend work:

- **superpowers:brainstorming**: before building any new screen, component or feature.
- **frontend-design** and **ui-ux-pro-max**: to pick the aesthetic direction, palette, typography and UX rules when designing or restyling UI.
- **impeccable:impeccable**: for a design pass and finish review on a built UI.
- **design-system**: when adding or changing tokens. Keep them in `src/constants/theme.ts` (primitive → semantic → component).
- **figma:figma-design-to-code**: mandatory before calling `get_design_context` for any Figma-to-code work.
- **design:design-critique** and **design:accessibility-review**: to review a finished screen.
- **superpowers:verification-before-completion**: before declaring done, run `npx expo lint` and `npx tsc --noEmit`.
- **ponytail:ponytail**: keep solutions minimal. Reuse existing components and hooks, and add no abstraction without a need.
- **graphify**: for architecture or "how does X relate to Y" questions. Query `graphify-out/` first when it exists.

Use the **Stitch MCP** to generate screens, variants and design systems. The `ui-styling` skill targets shadcn and Tailwind for web, so do not use it for React Native screens.
