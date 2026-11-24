# Icon Tabler có chuyển động: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan", "Animation (Reanimated)", "Visual verification"), spec, plan này và mọi file trong "Bản đồ file" của task mình trước khi sửa. Làm **từng task theo thứ tự**, tick `- [ ]` → `- [x]` khi có bằng chứng. Hết mỗi task chạy phần "Kiểm tra". Claude Code: commit theo "Commits when carrying out a plan" trong `CLAUDE.md` (một commit mỗi task, `git add <paths>`, không `Co-Authored-By`, không push). Agent khác: không commit, báo commit message đề xuất. Nói chuyện với người dùng bằng tiếng Việt; code, comment, commit message bằng tiếng Anh.
>
> REQUIRED SUB-SKILL: superpowers:subagent-driven-development (khuyên dùng) hoặc superpowers:executing-plans.

**Mục tiêu:** mọi icon trong app là Tabler Icons (MIT), đứng yên, và chuyển động một lần bằng Reanimated ở 6 chỗ có tương tác.

**Kiến trúc:** một script tải 38 icon Tabler từ jsDelivr và sinh `src/components/icon-paths.ts` (chỉ dữ liệu path + giấy phép). `Icon` giữ API `name` / `size` / `color` (70 chỗ gọi không đổi), vẽ bằng `react-native-svg`, bọc trong `Animated.View` có 4 kiểu chuyển động transform (`pop`, `wiggle`, `blink`, `nudge`) kích bằng `play` / `playOnMount`. Tab bar vẽ path Tabler trong `Svg` sẵn có, giữ nguyên hiệu ứng.

**Tech stack:** `expo ~58.0.23`, React Native 0.88.1, React 19 (React Compiler bật), Reanimated 4 + `react-native-worklets`, `react-native-svg 15.16.0`, TypeScript strict, Node ≥ 22.18 cho script. **Không thêm dependency**; bỏ `expo-symbols`.

**Spec:** `docs/superpowers/specs/2026-11-24-animated-icons-design.md` (Quyết định 1–12, bảng icon ở Quyết định 10). Trang chọn icon: `docs/design/proposals/tabler-icons.html` (mở bằng trình duyệt).

## Ràng buộc chung

- Tabler Icons outline **3.52.0**; chép path, không cài `@tabler/icons*`. `icon-paths.ts` có nguyên văn giấy phép MIT ("Copyright (c) 2020-2026 Paweł Kuna").
- Icon đứng yên mặc định; chỉ chuyển động ở 6 chỗ trong spec Quyết định 5, một lượt mỗi lần.
- Chuyển động chỉ bằng Reanimated 4 và chỉ `transform`. `withTiming` có `reduceMotion: ReduceMotion.System`; khi `useReducedMotion()` là true thì không chạy. Ngoài worklet đọc/ghi shared value bằng `.get()` / `.set()`.
- Thời lượng và biên độ chỉ lấy từ token `IconMotion` trong `src/constants/theme.ts`; màu chỉ qua `useTheme()`; không hex trong component. Light và dark.
- `Icon` luôn `aria-hidden`; nhãn trợ năng nằm ở nút chứa icon.
- React Compiler bật: không thêm `useMemo` / `useCallback`.
- File mà script Node import (`icon-paths.ts`) phải thuần: không import gì.

## Quyết định đã chốt (đổi được trước khi bắt đầu)

1. **Tên giữ nguyên.** `IconName` là 38 tên hiện có (`add`, `chevron-right`, …, kể cả `home`, `assessment`).
2. **`play` chỉ kích khi đổi sang giá trị truthy**; `playOnMount` đọc một lần lúc gắn; đổi `name` thì gắn lại (`key={name}`).
3. **Tab bar không dùng `Icon`.** Nó vẽ `ICON_PATHS[...]` trong `Svg` của mình để giữ quầng sáng (`G` vẽ lại nét màu `tabIndicatorGlow`) và độ dày nét riêng; chuyển động của tab vẫn là hiệu ứng nảy sẵn có.
4. **Nét 2** trên khung 24 cho `Icon` (chuẩn Tabler, hằng trong `icon.tsx` vì là đặc tính của bộ icon, không phải lựa chọn theme).
5. **Chuông chạy cả lần đọc đầu** sau đăng nhập nếu có thông báo chưa đọc.
6. **Trang chọn icon được giữ** làm hồ sơ thiết kế: chuyển `docs/design/tabler-preview.html` sang `docs/design/proposals/tabler-icons.html` ở Task 5. Cấu hình server `design-docs` trong `.claude/launch.json` là cấu hình máy, không commit.

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `scripts/icon-paths.mjs` | **Mới.** Bảng tên → Tabler; sinh `icon-paths.ts` | 1 |
| `src/components/icon-paths.ts` | **Mới, file sinh.** `ICON_PATHS` + giấy phép | 1 |
| `scripts/check-icons.mjs` | **Mới.** Kiểm `ICON_PATHS`; Task 2 thêm kiểm `icon.tsx` | 1, 2 |
| `package.json` | Script `check:icons` (Task 1); bỏ `expo-symbols` (Task 2) | 1, 2 |
| `src/constants/theme.ts` | Token `IconMotion` | 2 |
| `src/components/icon.tsx` | Viết lại: SVG + chuyển động | 2 |
| `src/components/floating-tab-bar.tsx` | `TabIcon` vẽ path Tabler | 3 |
| `src/components/choice-chips.tsx`, `dose-row.tsx`, `text-field.tsx`, `elder-card.tsx`, `elder-form.tsx`, `elder-switcher-header.tsx`, `notification-bell.tsx` | `play` / `playOnMount` | 4 |
| `AGENTS.md`, `docs/design/README.md`, `docs/design/proposals/tabler-icons.html` | Tài liệu | 5 |

---

### Task 1: Dữ liệu icon Tabler và `check:icons`

**Files:**
- Create: `scripts/icon-paths.mjs`, `scripts/check-icons.mjs`, `src/components/icon-paths.ts` (sinh ra)
- Modify: `package.json` (thêm script)

**Interfaces:**
- Produces: `export const ICON_PATHS: { readonly [name: string]: readonly string[] }` (38 khóa ở spec Quyết định 10, mỗi giá trị là các chuỗi `d` của path Tabler) trong `src/components/icon-paths.ts`; `npm run check:icons`.

- [x] **Step 1: Viết check trước**

`scripts/check-icons.mjs`:

```js
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ICON_PATHS } from '../src/components/icon-paths.ts';

// The 38 icons the app draws (docs/superpowers/specs/2026-11-24-animated-icons-design.md, decision 10).
const NAMES = [
  'add', 'arrow-forward', 'assessment', 'calendar-month', 'call', 'chat', 'check', 'check-circle',
  'chevron-right', 'close', 'contact-emergency', 'desktop', 'directions-walk', 'edit', 'expand-more',
  'group', 'health-and-safety', 'history', 'home', 'location-on', 'lock', 'mail', 'medical-information',
  'medication', 'monitor-heart', 'more', 'notes', 'notifications', 'open-in-full', 'person', 'photo-camera',
  'priority-high', 'remove', 'schedule', 'smartphone', 'visibility', 'visibility-off', 'warning',
];
assert.equal(NAMES.length, 38);
assert.deepEqual(Object.keys(ICON_PATHS).sort(), [...NAMES].sort());

// Every icon is a few stroked paths on Tabler's 24 px grid, without the invisible frame path.
for (const [name, paths] of Object.entries(ICON_PATHS)) {
  assert.ok(paths.length > 0, `${name} has no paths`);
  for (const d of paths) {
    assert.match(d, /^[Mm]/, `${name}: a path does not start with a move`);
    assert.notEqual(d, 'M0 0h24v24H0z', `${name} keeps Tabler's frame path`);
  }
}

// MIT asks for the notice to travel with the copied paths.
const generated = readFileSync('src/components/icon-paths.ts', 'utf8');
assert.match(generated, /MIT License/);
assert.match(generated, /Paweł Kuna/);

console.log('check:icons ok');
```

Thêm vào `package.json`, ngay sau dòng `check:ai-chat` (nhớ thêm dấu phẩy vào dòng `check:ai-chat`):

```json
    "check:icons": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-icons.mjs"
```

- [x] **Step 2: Chạy để thấy lỗi**

Run: `npm run check:icons`
Expected: FAIL, `Cannot find module …/src/components/icon-paths.ts`.

- [x] **Step 3: Viết script sinh file**

`scripts/icon-paths.mjs`:

```js
// Writes src/components/icon-paths.ts from Tabler Icons (MIT). Needs network: node scripts/icon-paths.mjs
// To add an icon: add a row to TABLER, run this script, then add the name to scripts/check-icons.mjs.
import { writeFileSync } from 'node:fs';

const VERSION = '3.52.0';
const CDN = `https://cdn.jsdelivr.net/npm/@tabler/icons@${VERSION}`;

// App icon name → Tabler outline icon (docs/superpowers/specs/2026-11-24-animated-icons-design.md, decision 10).
const TABLER = {
  add: 'plus',
  'arrow-forward': 'send',
  assessment: 'chart-bar',
  'calendar-month': 'calendar',
  call: 'phone',
  chat: 'message-circle',
  check: 'check',
  'check-circle': 'circle-check',
  'chevron-right': 'chevron-right',
  close: 'x',
  'contact-emergency': 'ambulance',
  desktop: 'device-desktop',
  'directions-walk': 'walk',
  edit: 'pencil',
  'expand-more': 'chevron-down',
  group: 'users',
  'health-and-safety': 'shield-heart',
  history: 'history',
  home: 'home',
  'location-on': 'map-pin',
  lock: 'lock',
  mail: 'mail',
  'medical-information': 'report-medical',
  medication: 'pill',
  'monitor-heart': 'heart-rate-monitor',
  more: 'dots',
  notes: 'notes',
  notifications: 'bell',
  'open-in-full': 'arrows-maximize',
  person: 'user',
  'photo-camera': 'camera',
  'priority-high': 'exclamation-mark',
  remove: 'minus',
  schedule: 'clock',
  smartphone: 'device-mobile',
  visibility: 'eye',
  'visibility-off': 'eye-off',
  warning: 'alert-triangle',
};

const text = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return response.text();
};

const license = (await text(`${CDN}/LICENSE`)).trim();
const rows = [];
for (const [name, tabler] of Object.entries(TABLER)) {
  const svg = await text(`${CDN}/icons/outline/${tabler}.svg`);
  // Icon draws <path> only; anything else would silently disappear.
  const others = svg.match(/<(?!\/|svg\b|path\b)[a-zA-Z]+/g);
  if (others) throw new Error(`${tabler}.svg has ${others.join(', ')}; only <path> is supported`);
  const paths = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((d) => d !== 'M0 0h24v24H0z');
  if (!paths.length) throw new Error(`${tabler}.svg has no paths`);
  rows.push(`  '${name}': [${paths.map((d) => `'${d}'`).join(', ')}],`);
}

const header = [
  `// Generated by scripts/icon-paths.mjs from Tabler Icons ${VERSION} (outline). Do not edit by hand.`,
  '// Each icon is stroked paths on a 24 px grid: 2 px round stroke, no fill.',
  '//',
  ...license.split('\n').map((line) => `// ${line}`.trimEnd()),
];
writeFileSync(
  'src/components/icon-paths.ts',
  `${header.join('\n')}\n\nexport const ICON_PATHS = {\n${rows.join('\n')}\n} as const;\n`,
);
console.log(`icon-paths: ${rows.length} icons`);
```

- [x] **Step 4: Sinh file**

Run: `node scripts/icon-paths.mjs`
Expected: `icon-paths: 38 icons`, file `src/components/icon-paths.ts` mới. Mở file: đầu là comment giấy phép MIT, sau đó `export const ICON_PATHS = {` với 38 dòng.

- [x] **Step 5: Chạy check**

Run: `npm run check:icons` → `check:icons ok`.
Run: `npx tsc --noEmit` → không lỗi. `npx expo lint` → không lỗi mới.

**Kiểm tra (Task 1):** `npm run check:icons`, `npx tsc --noEmit`, `npx expo lint`. App chưa đổi.

Commit:

```text
chore(assets): add Tabler icon paths and icon check
```

Files: `scripts/icon-paths.mjs`, `scripts/check-icons.mjs`, `src/components/icon-paths.ts`, `package.json`, cùng plan và spec này (`docs/superpowers/plans/2026-11-24-animated-icons.md`, `docs/superpowers/specs/2026-11-24-animated-icons-design.md`).

---

### Task 2: `Icon` vẽ Tabler và có chuyển động

**Files:**
- Modify: `src/constants/theme.ts` (thêm `IconMotion` ngay sau khối `TabBar`), `src/components/icon.tsx` (viết lại), `scripts/check-icons.mjs`, `package.json`, `package-lock.json`

**Interfaces:**
- Consumes: `ICON_PATHS` (Task 1).
- Produces:

```ts
export type IconName = keyof typeof ICON_PATHS; // the same 38 names as before
type IconProps = {
  name: IconName;
  size?: number;          // default 20
  color: ColorValue;
  play?: unknown;         // plays once each time it changes to a new truthy value
  playOnMount?: boolean;  // plays once as the icon appears; read once, at mount
};
export function Icon(props: IconProps): React.JSX.Element;
```

- [x] **Step 1: Thêm check cho `icon.tsx` trước**

Trong `scripts/check-icons.mjs`, trước `console.log`:

```js
// The platform symbol set is gone; every icon comes from ICON_PATHS.
const icon = readFileSync('src/components/icon.tsx', 'utf8');
assert.doesNotMatch(icon, /expo-symbols/);
assert.match(icon, /ICON_PATHS/);
```

Run: `npm run check:icons`
Expected: FAIL ở `assert.doesNotMatch(icon, /expo-symbols/)`.

- [x] **Step 2: Token `IconMotion`**

Trong `src/constants/theme.ts`, ngay sau khối `export const TabBar = { … } as const;`:

```ts
/** One-off icon motions after a tap (Icon's `play`). Durations are milliseconds, angles degrees. */
export const IconMotion = {
  popDuration: 300,
  popFrom: 0.8,
  popPeak: 1.12,
  wiggleDuration: 500,
  wiggleAngle: 14,
  blinkDuration: 240,
  blinkScale: 0.1,
  nudgeDuration: 240,
  nudgeDistance: 3,
} as const;
```

- [x] **Step 3: Viết lại `src/components/icon.tsx`**

```tsx
import { useEffect, useRef, useState } from 'react';
import type { ColorValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { ICON_PATHS } from '@/components/icon-paths';
import { IconMotion } from '@/constants/theme';

export type IconName = keyof typeof ICON_PATHS;
type Motion = 'pop' | 'wiggle' | 'blink' | 'nudge';

// The icons that move after a tap, and how. Every other icon stays still.
const MOTION: Partial<Record<IconName, Motion>> = {
  check: 'pop',
  'check-circle': 'pop',
  notifications: 'wiggle',
  visibility: 'blink',
  'expand-more': 'nudge',
};

const DURATION: Record<Motion, number> = {
  pop: IconMotion.popDuration,
  wiggle: IconMotion.wiggleDuration,
  blink: IconMotion.blinkDuration,
  nudge: IconMotion.nudgeDuration,
};

// Tabler's own stroke on its 24 px grid.
const STROKE = 2;

// Stands in for the last `play` value when the icon should play as it appears.
const MOUNT = Symbol('mount');

type IconProps = {
  name: IconName;
  size?: number;
  color: ColorValue;
  /** Plays once each time this changes to a new truthy value, e.g. `play={open}`. */
  play?: unknown;
  /** Plays once as the icon appears; for icons that appear because of a tap. Read at mount only. */
  playOnMount?: boolean;
};

/** A Tabler icon. It rests, and moves only when told to and never under "reduce motion". */
export function Icon({ name, ...rest }: IconProps) {
  // A new name is a new icon: it starts at rest and counts as appearing.
  return <MovingIcon key={name} name={name} {...rest} />;
}

function MovingIcon({ name, size = 20, color, play, playOnMount = false }: IconProps) {
  const reduced = useReducedMotion();
  const motion = MOTION[name];
  // 1 is at rest; a play runs it from 0 back to 1.
  const progress = useSharedValue(1);
  const [onMount] = useState(playOnMount);
  const last = useRef<unknown>(onMount ? MOUNT : play);

  useEffect(() => {
    if (Object.is(last.current, play)) return;
    const fire = last.current === MOUNT || Boolean(play);
    last.current = play;
    if (!fire || !motion || reduced) return;
    cancelAnimation(progress);
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: DURATION[motion],
        easing: Easing.out(Easing.quad),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [play, motion, reduced, progress]);

  const style = useAnimatedStyle(() => {
    const t = progress.get();
    switch (motion) {
      case 'pop':
        return { transform: [{ scale: interpolate(t, [0, 0.6, 1], [IconMotion.popFrom, IconMotion.popPeak, 1]) }] };
      case 'wiggle': {
        const angle = IconMotion.wiggleAngle;
        const turn = interpolate(t, [0, 0.2, 0.45, 0.7, 1], [0, -angle, angle * 0.85, -angle * 0.57, 0]);
        return { transform: [{ rotate: `${turn}deg` }] };
      }
      case 'blink':
        return { transform: [{ scaleY: interpolate(t, [0, 0.45, 1], [1, IconMotion.blinkScale, 1]) }] };
      case 'nudge':
        return { transform: [{ translateY: interpolate(t, [0, 0.5, 1], [0, IconMotion.nudgeDistance, 0]) }] };
      default:
        return {};
    }
  });

  return (
    <Animated.View aria-hidden style={style}>
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
        strokeLinejoin="round">
        {ICON_PATHS[name].map((d, index) => (
          <Path key={index} d={d} />
        ))}
      </Svg>
    </Animated.View>
  );
}
```

Nếu `react-hooks/exhaustive-deps` hoặc React Compiler báo về `last` / `progress`, làm theo gợi ý của lint nhưng giữ đúng hành vi (chạy khi `play` đổi sang truthy, hoặc một lần khi gắn với `playOnMount`); ghi lại thay đổi trong báo cáo.

- [x] **Step 4: Bỏ `expo-symbols`**

Run: `rg "expo-symbols" src app.json` → không còn kết quả. Rồi `npm uninstall expo-symbols`.

- [x] **Step 5: Chạy check, typecheck, lint**

Run: `npm run check:icons` → `check:icons ok`. `npx tsc --noEmit` → không lỗi. `npx expo lint` → không lỗi mới. Mọi `npm run check:*` khác vẫn pass.

- [ ] **Step 6: Xem trên emulator (nếu có)**

`adb devices`. Nếu có emulator và app đã cài: `npx expo start` (port 8081, chạy nền), `adb reverse tcp:8081 tcp:8081`, mở app, reload (`adb shell input keyevent 46 46`). Cần phiên đăng nhập sẵn (không gõ mật khẩu; nếu ở màn Welcome thì ghi "chưa đăng nhập, không kiểm được"). Xem Trang chủ, Lịch trình, Hồ sơ, Thông báo ở light và dark (`adb shell "cmd uimode night yes"`, xong đặt `no`), chụp `adb exec-out screencap -p > <thư mục nháp>/<màn>-<theme>.png`. Đạt: icon hiện đủ, đúng màu token, cỡ tương đương trước, không icon nào tự chuyển động khi mở màn; `adb logcat -d ReactNativeJS:V AndroidRuntime:E *:S` không có lỗi. Không có emulator: ghi "không kiểm được trên thiết bị".

**Kiểm tra (Task 2):** `npm run check:icons`, mọi `npm run check:*`, `npx tsc --noEmit`, `npx expo lint`, Step 6.

Commit:

```text
feat(theme): draw icons from Tabler with tap motions

Icon keeps its name/size/color API, so call sites do not change. Icons
rest, and move only when a parent passes play or playOnMount.
```

Files: `src/components/icon.tsx`, `src/constants/theme.ts`, `scripts/check-icons.mjs`, `package.json`, `package-lock.json`.

---

### Task 3: Tab bar vẽ path Tabler

**Files:**
- Modify: `src/components/floating-tab-bar.tsx` (hằng `ICONS`, `TabIcon`, import `react-native-svg`)

**Interfaces:**
- Consumes: `ICON_PATHS` (Task 1), `IconName` (Task 2).

- [x] **Step 1: Thay `ICONS` bằng `TAB_ICONS`**

Xóa hằng `ICONS` (comment "The five artboard icons, on a 24 px grid." và các path). Thêm ở chỗ đó:

```tsx
// Route name → Tabler icon, drawn here rather than through Icon to keep the glow and stroke weights.
const TAB_ICONS: Record<string, IconName> = {
  index: 'home',
  schedule: 'calendar-month',
  care: 'health-and-safety',
  reports: 'assessment',
  profile: 'person',
};
```

Thêm import:

```tsx
import type { IconName } from '@/components/icon';
import { ICON_PATHS } from '@/components/icon-paths';
```

- [x] **Step 2: Thay `shape` trong `TabIcon`**

Thay toàn bộ khối `const shape = ( <> … </> );` bằng:

```tsx
  const shape = ICON_PATHS[TAB_ICONS[name] ?? 'home'].map((d, index) => <Path key={index} d={d} />);
```

Giữ nguyên phần còn lại của `TabIcon`: `scale`, `first`, `useEffect`, `style`, `<Animated.View aria-hidden style={style}>`, `<Svg … stroke={selected ? theme.tabActive : theme.tabInactive} strokeWidth={selected ? TabBar.activeStrokeWidth : TabBar.strokeWidth} …>`, dòng `G` quầng sáng và `{shape}`.

- [x] **Step 3: Dọn import**

Import `react-native-svg` thành `import Svg, { Defs, G, Mask, Path, Rect } from 'react-native-svg';` (`Circle` không còn dùng; `Rect` vẫn dùng cho notch). Run: `npx expo lint` để chắc không còn tên thừa.

- [ ] **Step 4: Xem trên emulator (nếu có)**

Bấm lần lượt 5 tab: icon tab mới nảy như cũ, có quầng sáng và nét dày; tab cũ về xám, nét mảnh. Hình icon là Tabler (nhà, lịch, khiên có tim, biểu đồ cột, người). Light và dark, chụp ảnh. Không có emulator: ghi "không kiểm được trên thiết bị".

**Kiểm tra (Task 3):** `npx tsc --noEmit`, `npx expo lint`, `npm run check:icons`, Step 4.

Commit:

```text
feat(nav): draw tab bar icons from Tabler
```

Files: `src/components/floating-tab-bar.tsx`.

---

### Task 4: Năm chỗ chạy chuyển động

**Files:**
- Modify: `src/components/choice-chips.tsx`, `src/components/dose-row.tsx`, `src/components/text-field.tsx`, `src/components/elder-card.tsx`, `src/components/elder-form.tsx`, `src/components/elder-switcher-header.tsx`, `src/components/notification-bell.tsx`

**Interfaces:**
- Consumes: `Icon` với `play` / `playOnMount` (Task 2).

- [x] **Step 1: Chip — `check` khi vừa chọn**

Trong `ChoiceChips`, thêm sau `const theme = useTheme();`:

```tsx
  // Ticks that appear because of a tap play; ticks already there when the form opens do not.
  const [touched, setTouched] = useState(false);
```

`onPress` của `Pressable` thành:

```tsx
              onPress={() => {
                setTouched(true);
                onChange(selected && allowClear ? '' : option.value);
              }}
```

Hai dòng `<Icon name="check" size={18} color={theme.primary} />` trong `ChoiceChips` thêm `playOnMount={touched}`.

Trong `CheckChips`: thêm cùng hai dòng `touched` sau `const theme = useTheme();`; `onPress` thành:

```tsx
              onPress={() => {
                setTouched(true);
                onChange(
                  checked ? value.filter((item) => item !== option.value) : [...value, option.value],
                );
              }}
```

và `<Icon name="check" size={18} color={theme.primary} playOnMount={touched} />`. Thêm `useState` vào import từ `react` (tạo dòng import nếu file chưa có).

- [x] **Step 2: Liều — `check-circle` khi vừa ghi đã uống**

Trong `DoseRow`, sau `const { status } = intake;`:

```tsx
  // Recorded while this row was on screen: the check plays as it appears.
  const [openAtMount] = useState(status !== 'TAKEN');
```

`<Icon name="check-circle" size={18} color={theme.onSuccessSoft} playOnMount={openAtMount} />`. Thêm `import { useState } from 'react';` lên đầu file.

Kiểm chỗ gọi (`rg -n "<DoseRow" src`): ghi trong báo cáo dòng có `key` theo id liều không, và màn có thay danh sách bằng skeleton khi tải lại sau khi ghi không (nếu có, chuyển động không thấy được; chỉ ghi lại, không sửa luồng tải).

- [x] **Step 3: Ô mật khẩu — `visibility` khi bấm**

Trong `TextField`, sau `const [hidden, setHidden] = useState(secure);`:

```tsx
  const [toggled, setToggled] = useState(false);
```

Nút hiện/ẩn:

```tsx
            onPress={() => {
              setHidden(!hidden);
              setToggled(true);
            }}
```

và `<Icon name={hidden ? 'visibility' : 'visibility-off'} color={theme.textSecondary} playOnMount={toggled} />`. (`visibility-off` không có kiểu chuyển động nên prop không làm gì.)

- [x] **Step 4: `expand-more` khi mở**

- `src/components/elder-card.tsx`: `<Icon name="expand-more" size={24} color={theme.textSecondary} play={expanded} />`
- `src/components/elder-form.tsx`: `<Icon name="expand-more" size={24} color={theme.textSecondary} play={open} />`
- `src/components/elder-switcher-header.tsx`: `<Icon name="expand-more" size={18} color={theme.textSecondary} play={picking} />`

Giữ nguyên style lật `flipped`.

- [x] **Step 5: Chuông khi số chưa đọc tăng**

Trong `NotificationBell`, sau `const unread = useUnreadCount();`:

```tsx
  // Rings when the count goes up; a bell mounted on another tab starts from the current count.
  const [seen, setSeen] = useState(unread);
  const [rings, setRings] = useState(0);
  if (unread !== seen) {
    setSeen(unread);
    if (unread > seen) setRings(rings + 1);
  }
```

`<Icon name="notifications" size={Spacing.four} color={theme.primary} play={rings} />`. Thêm `import { useState } from 'react';`.

- [ ] **Step 6: Xem trên emulator (nếu có)**

Light và dark:
- Form người thân: bấm chip (giới tính / quan hệ) → tick nảy một lần; mở form sửa có sẵn lựa chọn → tick không nảy.
- Ghi một liều "Kiểm thử …" đã uống → `check-circle` nảy một lần; vào lại màn → không nảy. Dữ liệu tạo để thử đặt tên "Kiểm thử …" và lưu trữ khi xong; không đụng dữ liệu thật của người dùng.
- Ô có `secure` (nếu không màn nào dùng, ghi "không kiểm được" và lý do).
- Thẻ người thân ở Hồ sơ, mục của Form người thân, header đổi người thân (cần ≥ 2 người thân): mở → mũi tên nhích xuống; đóng → không.
- Chuông: khi số chưa đọc tăng → lắc; giảm → không.
Không có emulator: ghi "không kiểm được trên thiết bị".

**Kiểm tra (Task 4):** `npx tsc --noEmit`, `npx expo lint`, mọi `npm run check:*`, Step 6.

Commit:

```text
feat(theme): play icon motions after taps on chips, doses and toggles
```

Files: 7 file ở mục Files của task.

---

### Task 5: Reduce motion, hiệu năng, tài liệu

**Files:**
- Modify: `AGENTS.md`, `docs/design/README.md`, plan này ("Kết quả thực thi")
- Move: `docs/design/tabler-preview.html` → `docs/design/proposals/tabler-icons.html`

- [ ] **Step 1: Reduce motion (nếu có emulator)**

`adb shell settings put global transition_animation_scale 0`, khởi động lại app. Lặp các thao tác ở Task 4 Step 6 và bấm qua 5 tab: không icon nào chuyển động, tab không nảy. Đặt lại `adb shell settings put global transition_animation_scale 1`.

- [ ] **Step 2: Hiệu năng (nếu có emulator)**

Cuộn nhanh danh sách thuốc (`elder/[id]/medications`) và tab Hồ sơ lên xuống 10 lần: không giật thấy được; `adb logcat -d ReactNativeJS:V AndroidRuntime:E *:S` không có lỗi.

- [x] **Step 3: Sửa `AGENTS.md`**

- Danh sách check script (sau dòng `check:reports`): thêm `` - `npm run check:icons` — the icon set: names, Tabler paths and licence (`scripts/check-icons.mjs`) ``.
- Mục "Code style", câu liệt kê component dùng lại: sau `` `Avatar` `` thêm `` , `Icon` ``. Ngay sau gạch đầu dòng đó thêm một gạch mới: `` - Icons are Tabler Icons (MIT) drawn by `Icon` (`src/components/icon.tsx`) from `src/components/icon-paths.ts`, which `scripts/icon-paths.mjs` generates. To add one, add a row to that script's table, run `node scripts/icon-paths.mjs`, and add the name to `scripts/check-icons.mjs`. An icon moves only through `Icon`'s `play` / `playOnMount` (tokens in `IconMotion`). ``

- [x] **Step 4: Sửa `docs/design/README.md`**

- Mục tab bar, dòng "**Icon:** nét 1,8, cỡ 26…": thêm ngay sau "**Icon:**" cụm "hình Tabler Icons (đổi 24/11/2026),". Giữ nguyên phần còn lại (nét, màu, quầng sáng).
- Mục "Tương tác và chuyển động": thêm một gạch: "Icon: bộ Tabler Icons, đứng yên. Chỉ chuyển động một lượt sau tương tác: tick của chip và liều vừa uống nảy (`pop`, 300 ms), mắt hiện mật khẩu nháy (`blink`, 240 ms), mũi tên mở dropdown nhích xuống (`nudge`, 240 ms), chuông lắc khi có thông báo mới (`wiggle`, 500 ms). Token `IconMotion`; tắt khi giảm chuyển động."
- Run: `rg -n "Material Symbols|SF Symbols|expo-symbols" docs/design/README.md AGENTS.md CLAUDE.md` và sửa chỗ nào còn nói icon lấy từ đó.

- [x] **Step 5: Lưu trang chọn icon**

`git mv` không dùng được (file chưa được theo dõi): `mv docs/design/tabler-preview.html docs/design/proposals/tabler-icons.html`.

- [x] **Step 6: Nghiệm thu cuối**

Run: `npx expo lint`, `npx tsc --noEmit`, `npm run check:icons` và mọi `npm run check:*` khác. Tất cả pass. Ghi "Kết quả thực thi" cuối plan này: commit từng task, điều chưa kiểm được trên thiết bị.

**Kiểm tra (Task 5):** như Step 6.

Commit:

```text
docs: record the Tabler icon set and its motions
```

Files: `AGENTS.md`, `docs/design/README.md`, `docs/design/proposals/tabler-icons.html`, `docs/superpowers/plans/2026-11-24-animated-icons.md`.

---

## Việc cần hỏi

Không có.

## Tự rà soát

- Phủ spec: Quyết định 1, 10, 11 → Task 1 (11 cũng Task 5 Step 3); 2, 3, 4, 6, 7, 8, 9 → Task 2; 5 → Task 3–4; 7 (tab bar) → Task 3; 12 → commit theo task. Kiểm tra của spec → Task 2 Step 6, Task 3 Step 4, Task 4 Step 6, Task 5 Step 1–2.
- Tên dùng chung: `ICON_PATHS`, `IconName`, `Icon` props `play` / `playOnMount`, `IconMotion` (`popDuration`, `popFrom`, `popPeak`, `wiggleDuration`, `wiggleAngle`, `blinkDuration`, `blinkScale`, `nudgeDuration`, `nudgeDistance`), `TAB_ICONS`.
- Task 1 cần mạng (jsDelivr). Các bước emulator là "nếu có"; báo rõ khi không kiểm được.

## Kết quả thực thi

Commit từng task trên nhánh `fix/redesign-UI`:

- Task 1: `14458f0` chore(assets): add Tabler icon paths and icon check
- Task 2: `5c47fba` feat(theme): draw icons from Tabler with tap motions
- Task 3: `d81d3de` feat(nav): draw tab bar icons from Tabler
- Task 4: `a0e7d87` feat(theme): play icon motions after taps on chips, doses and toggles
- Task 5: `docs: record the Tabler icon set and its motions`

Chưa kiểm được trên thiết bị (không có emulator, `adb devices` trống): Task 2 Step 6, Task 3 Step 4, Task 4 Step 6, Task 5 Step 1–2 (reduce motion và hiệu năng cuộn).

Lưu ý: cả hai lần bấm "Hiện" và "Ẩn" đều nháy, kể từ bản sửa của lần review cuối (`visibility-off` cũng có `blink`).
