# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md holds the Expo rules, the command list (`expo install`, `expo lint`, `tsc --noEmit`, `expo-doctor`) and the docs-first policy. Everything below is repo-specific and does not repeat it.

## Commands

- Package manager is **npm** (`package-lock.json`), so use `npx`, not `bunx`.
- `npm run web | ios | android` start the dev server for one platform. `npm start` shows all targets.
- There is **no test runner configured**. Jest is not installed, so there is no single-test command until it is added.
- `npm run reset-project` moves the starter code to `app-example/` and blanks `src/app`. Do not run it casually.

## Architecture

- Expo SDK 57, React Native 0.86, React 19. Routes live in `src/app/` (Expo Router). `app.json` enables `typedRoutes` and the **React Compiler** (`reactCompiler: true`), so avoid manual `useMemo`/`useCallback` unless there is a measured reason.
- Path alias: `@/*` → `src/*`, and `@/assets/*` → `assets/*`.
- `src/app/_layout.tsx` is the root. It wraps the app in a React Navigation `ThemeProvider` chosen by `useColorScheme()`, plus `AnimatedSplashOverlay`, and renders `AppTabs`. The tab bar is a component (`src/components/app-tabs`), not the `(tabs)` route-group convention.
- **Platform split by file suffix:** `app-tabs.tsx` / `app-tabs.web.tsx`, `animated-icon.tsx` / `animated-icon.web.tsx`, `use-color-scheme.ts` / `use-color-scheme.web.ts`. When changing one variant, check whether its sibling needs the same change. Metro and TypeScript resolve the `.web` file only on web.
- **Theming:** colors and fonts are defined in `src/constants/theme.ts` and read through `src/hooks/use-theme.ts`. UI is built on `themed-text` / `themed-view`, so avoid hard-coded colors. `src/global.css` only defines web font CSS variables. `animated-icon.module.css` is web-only.
- `userInterfaceStyle` is `automatic`, so every screen must work in light and dark.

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
