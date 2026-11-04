---
target: UI hiện tại trên emulator
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 3
target_identity: "file:D:\\FPT\\ELCA\\elca-mobile\\src\\app\\(app)\\(tabs)"
timestamp: 2026-11-04T05-24-47Z
slug: src-app-app-tabs
---
# Critique: ELCA Connect on Android emulator (5 tabs + Notifications, Elly, medication and elder detail), 2026-11-04

Method: dual-agent (A: design review from 40 screenshots · B: detector + uiautomator dumps + theme contrast)

## Heuristics 24/40 (Acceptable)
1 Status 3 (light status bar invisible) · 2 Real world 2 (English notifications, no date on Home) · 3 Control 2 (no undo after Đã uống; Đã uống muộn dead-ends on MISSED) · 4 Consistency 2 (Care has no header) · 5 Error prevention 3 · 6 Recognition 2 (icon-only tabs) · 7 Efficiency 2 (no Elly button) · 8 Minimalism 2 (missed dose said 3 times; unbounded missed list) · 9 Recovery 3 · 10 Help 3

## Detector
impeccable detect does not read TSX/RN styles: 0 findings is a coverage gap, not clean.

## Priority issues
- P0 Light-mode status bar invisible after sign-in: only StatusBar is style="light" in src/app/(auth)/welcome.tsx:55. Fix: StatusBar style="auto" in the signed-in layout. (harden)
- P1 Tab bar: icon-only, light indicator 2.25:1, dark active vs inactive same luminance, notch mask shows content through it (src/components/floating-tab-bar.tsx). Fix: labels 11-12px, stronger active state. (clarify)
- P1 Missed dose: warning repeated 3x on Schedule, no next step; Đã uống muộn fails on MISSED (BE-10). Fix: one signal + action. (distill)
- P1 Status graphics fail 3:1 in light: warning #F4A261 2.06:1, success #52B788 2.47:1 on card (report cells, progress bar, legend, dose border). (colorize)
- P2 Reports missed list unbounded/flat. (layout)
- P2 Care tab: no header, content scrolls under status bar (care.tsx:28). (polish)
- P2 Notifications English from backend; label join adds ".." (src/utils/notifications.ts:91-93). (clarify)
- P2 Elly answers show raw markdown bullets (ai-message.tsx:18 only parses **bold**). (polish)

## Persona red flags
Jordan: cannot read icon tabs. Sam: invisible status bar, raw * read aloud, duplicate notification labels. Casey: Đã uống/Bỏ qua with no undo. Adult child: Home lacks date and who-handled-it; 56 identical English reminders.
