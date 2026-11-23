# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

AGENTS.md is the shared guide for every agent: commands, git workflow, how to carry out a plan, code style, architecture, design rules and visual verification. Everything below only concerns Claude Code and does not repeat it.

## Commits when carrying out a plan

This overrides "Git workflow" and step 6 of "Working from a plan" in AGENTS.md, for Claude Code only.

When the user has reviewed a plan in `docs/superpowers/plans/` and tells you to start implementing it ("bắt đầu implement", "làm đi"), carry out its tasks in order and commit after each one:

- Commit only when that task's "Kiểm tra" commands pass. If one fails and you cannot fix it inside the task, stop, leave the task uncommitted and report.
- One commit per task, holding only that task's files (`git add <paths>`, never `git add -A`), with the git identity already configured on the machine (`git config user.name` / `user.email`). Do not pass `--author` and do not change the git config.
- The message follows "Git workflow" in AGENTS.md, with no `Co-Authored-By` line.
- If the current branch is `dev`, create a branch for the plan first (e.g. `feature/<plan-topic>`) and say its name.
- Never push, and never commit outside this case. A question such as "có thể commit không?" is not a request to commit.
- After the last task, report each task's commit hash and subject.

## Stitch

The Stitch project **"Hệ thống ELCA"** is `projects/508311047530453086`. Use the Stitch MCP (`get_project`, `list_screens`, `get_screen`) to read a screen that is not in `docs/design/artboards/`; most screens are hidden, so list them rather than guessing. Use it to generate screens, variants and design systems too.

- **Design system:** "Clinic Warmth", asset `assets/5b1af7239e13494188b2297d98189d6e` (v2). Pass this id as `designSystem` when generating or editing screens.
- **Open conflict:** the project-level theme (`get_project`) still lists Geist Mono for metric labels and the design system asset v2 lists Outfit. Follow v2 with Lexend in place of Outfit unless told otherwise.

## Skills

Use these skills for frontend work:

- **superpowers:brainstorming**: before building any new screen, component or feature.
- **superpowers:writing-plans**: to write a plan into `docs/superpowers/plans/` that another agent can carry out (see "Working from a plan" in AGENTS.md).
- **frontend-design** and **ui-ux-pro-max**: to pick the aesthetic direction, palette, typography and UX rules when designing or restyling UI.
- **impeccable:impeccable**: for a design pass and finish review on a built UI.
- **design-system**: when adding or changing tokens. Keep them in `src/constants/theme.ts` (primitive → semantic → component).
- **figma:figma-design-to-code**: mandatory before calling `get_design_context` for any Figma-to-code work.
- **design:design-critique** and **design:accessibility-review**: to review a finished screen.
- **superpowers:verification-before-completion**: before declaring done, run `npx expo lint` and `npx tsc --noEmit`.
- **ponytail:ponytail**: keep solutions minimal. Reuse existing components and hooks, and add no abstraction without a need.
- **graphify**: for architecture or "how does X relate to Y" questions. Query `graphify-out/` first when it exists.

The `ui-styling` skill targets shadcn and Tailwind for web, so do not use it for React Native screens.
