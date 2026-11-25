# Báo cáo tuân thủ uống thuốc (redesign): kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan" và "Animation (Reanimated)"), toàn bộ plan này và mọi file trong "Bản đồ file" trước khi sửa. Làm **từng task theo thứ tự**, tick `- [ ]` → `- [x]` khi có bằng chứng. Hết mỗi task: chạy phần "Kiểm tra", **dừng** và báo (đã đổi gì, kết quả lệnh, chưa kiểm tra được gì, commit message đề xuất). Không tự `git commit` / `git push` (Claude Code: xem "Commits when carrying out a plan" trong `CLAUDE.md`). Nói chuyện với người dùng bằng tiếng Việt; code, comment, commit message bằng tiếng Anh.
>
> REQUIRED SUB-SKILL: superpowers:subagent-driven-development (khuyên dùng) hoặc superpowers:executing-plans.

**Mục tiêu:** thay phần "Tuân thủ uống thuốc" của tab Báo cáo bằng: segment trượt 7/30 ngày, thẻ tóm tắt có donut và lưới 2×2, lịch sử 7 ngày dạng dải ngày hoặc biểu đồ cột 30 ngày, và bottom sheet chi tiết một ngày; chuyển động êm, tôn trọng "giảm chuyển động".

**Kiến trúc:** quy tắc thuần (đếm theo ngày, dấu tóm tắt ngày, câu chữ, chỉ số cột khi chạm) thêm vào `src/utils/reports.ts` có check Node. Màn đọc liều **30 ngày một lần** rồi tính kỳ 7 hoặc 30 ngày ở client, nên đổi kỳ không tải lại và số liệu chạy từ giá trị cũ sang giá trị mới. Bốn component mới (`AdherenceSummary`, `WeekTimeline`, `AdherenceBars`, `DaySheet`) và một hook (`useCountUp`); `SegmentedControl` có thêm thanh trượt. Ba khối dưới (Theo từng thuốc, Liều bị lỡ & bỏ qua, Lịch khám) giữ dữ liệu và hành vi.

**Tech stack:** `expo ~58.0.23`, React Native 0.88, React 19 (React Compiler bật), Reanimated `^4.7.1` + `react-native-worklets`, `react-native-svg 15.16.0`, TypeScript strict. **Không thêm dependency.** Đối chiếu docs Reanimated 4 khi một API không có như plan viết (có thể đã chuyển sang `react-native-worklets`).

**Spec (nguồn yêu cầu):**
- Brief người dùng gửi ngày 23/11/2026 ("UI/UX Implementation Brief – Medication Adherence Report"), tóm tắt ở mục "Brief" bên dưới.
- Mockup đã duyệt: `docs/design/proposals/reports-adherence.html` (mở bằng trình duyệt; bảng bên phải có 7 điểm đã duyệt).
- `docs/design/README.md`, mục "Báo cáo (`Reports`)" (quy tắc tỷ lệ, ngưỡng 80%, kỳ gồm hôm nay).
- Code hiện tại: `src/app/(app)/(tabs)/reports.tsx`, `src/utils/reports.ts`, `scripts/check-reports.mjs`.

## Brief (tóm tắt, đã chốt với người dùng)

- 4 section: (1) segment "7 ngày qua" / "30 ngày qua"; (2) thẻ trắng bo 16: donut %, số liều đã uống / liều tính, câu trạng thái ngắn, lưới 2×2 Đã uống / Bị lỡ / Bỏ qua / Đang chờ; (3) lịch sử: 7 ngày là dải 7 cột (thứ, ngày, dấu tóm tắt), chạm mở chi tiết; 30 ngày là biểu đồ cột, chạm chọn cột hiện ngày và %; (4) bottom sheet: ngày, tổng số liều, tên thuốc, giờ theo lịch, giờ thực tế, trạng thái từng liều, cuộn được.
- Chuyển động: nút 100–150 ms ease-out; segment 200–250 ms; card vào 250–350 ms; biểu đồ 350–500 ms; donut 600–800 ms ease-out không vượt đích, chạy từ giá trị cũ; số đếm 350–500 ms; ô ngày so le 30–40 ms, nhích 4–6 px; cột mọc từ đáy, tổng ≤ 650 ms; sheet mở 300–400 ms, đóng 200–300 ms; vào màn so le 50–80 ms, chỉ lần đầu.
- Không coi liều Đang chờ là bị lỡ. Không bịa số liệu. Giữ header, điều hướng, tab bar.

## Ràng buộc chung

- Màu, cỡ, bo góc, thời lượng chỉ lấy từ `src/constants/theme.ts` qua `useTheme()`; không hex, không số lẻ trong màn hay component. Mọi thứ chạy cả light và dark.
- Lexend; chọn độ đậm bằng `Fonts.*`, không `fontWeight`.
- Đang tải là `Skeleton` theo đúng bố cục cuối, không spinner. Lỗi tải là `ErrorNotice` + "Thử lại".
- Đỏ `emergency` không dùng ở đây. Liều lỡ và dưới 80% dùng `warning` / `warningStrong`.
- Vùng chạm ≥ 44 px. Nút chỉ có icon có `accessibilityLabel`. Màu luôn đi kèm icon hoặc chữ.
- Reanimated 4 cho mọi chuyển động; không dùng `Animated` của React Native. Ngoài worklet đọc/ghi shared value bằng `.get()` / `.set()`; gọi code JS từ worklet bằng `scheduleOnRN` (`react-native-worklets`). Layout animation và `with*` có `ReduceMotion.System`; CSS transition / animation bị bỏ khi `useReducedMotion()` là `true`. Chỉ animate `transform` và `opacity` (chiều cao card do `LinearTransition` lo).
- React Compiler bật: không thêm `useMemo` / `useCallback`.
- `src/utils/reports.ts` giữ thuần: không import React Native, không import `@/` lúc chạy (chỉ `import type`), không import file `.ts` khác (hàm giờ nhỏ được chép lại, như `src/utils/intakes.ts`).
- Tỷ lệ giữ nguyên: TAKEN / (TAKEN + MISSED + SKIPPED), PENDING không tính, CANCELLED bỏ; cảnh báo khi `taken * 100 < total * 80`.

## Quyết định đã chốt (đổi được trước khi bắt đầu)

1. **Ba khối dưới giữ lại**, chỉ đặt dưới 4 section mới, cùng kiểu card (người dùng chọn 23/11).
2. **30 ngày: chạm cột chỉ chọn cột** và cập nhật dòng ngày + %; nút "Xem chi tiết" mở sheet (người dùng chọn 23/11). Mặc định chọn hôm nay (cột cuối).
3. **Token mới `pending` / `pendingSoft` / `onPendingSoft`** cho "Đang chờ": light `#667D89` / `#E9EFF2` / `#3F5562`, dark `#A3B8C4` / `#24394F` / `#CFDDE6`. Các màu khác dùng token có sẵn (`primary`, `warning`, `outline`), không lấy hex của brief.
4. **Donut và cột cam khi dưới 80%**, teal khi từ 80% (giữ quy tắc đang có).
5. **Câu trạng thái:** "Uống thuốc đều đặn trong kỳ." / "Dưới 80%: cần nhắc uống thuốc đúng giờ hơn." / "Chưa có liều nào để tính trong kỳ này."; thêm "Chưa tính n liều đang chờ." khi có PENDING.
6. **Dấu tóm tắt ngày** (7 ngày), xét theo thứ tự: có MISSED (cam, `priority-high`) → có SKIPPED (xám, `remove`) → còn PENDING (xanh xám, viền đứt, `schedule`) → uống đủ (teal đặc, `check`) → không có liều (vòng rỗng). Dưới dấu là "đã uống/tổng liều theo lịch" (tổng gồm cả PENDING).
7. **Ngày chưa có liều để tính** (chỉ PENDING hoặc không có liều) vẽ một gạch rỗng cao 4, không vẽ cột 0%. Có vạch đứt 80%.
8. **Đọc 30 ngày một lần.** `GET /elder-profiles/{id}/medication-intakes` với kỳ 30 ngày (≤ 31, đúng giới hạn backend), `REPORT_MAX_PAGES` như cũ; kỳ 7 ngày tính từ cùng dữ liệu. Đổi kỳ không tải lại liều. Đếm lịch khám vẫn theo kỳ và tải lại khi đổi kỳ (khối đó có skeleton riêng).
9. **Sheet là `Modal` trong suốt** (như `AiConversationActions`), không dùng Modal animation; trượt bằng Reanimated. **Kéo để đóng chỉ ở phần đầu sheet** (tay nắm + tiêu đề) bằng responder của View; danh sách cuộn tự do. Khác mockup (mockup cho kéo từ danh sách khi đã ở đầu): `react-native-gesture-handler` chưa được gắn (`GestureHandlerRootView` không có trong app), nên không thêm. ponytail: muốn kéo từ danh sách thì gắn gesture-handler và `Gesture.Native()` chạy cùng `Gesture.Pan()`.
10. **Thanh trượt áp dụng cho mọi `SegmentedControl`** (cả Lịch trình: Thuốc / Lịch khám), vì một prop bật/tắt chỉ có một người dùng. Nếu người dùng muốn giữ Lịch trình như cũ, đổi trước khi bắt đầu Task 2.
11. **Sheet chỉ đọc:** không có nút "Đã uống" / "Bỏ qua" (brief không yêu cầu; ghi nhận liều vẫn ở Lịch trình và Trang chủ).
12. **Vào màn:** dùng `Enter` có sẵn (`FadeInDown`, 280 ms, so le 60 ms) cho segment, thẻ tóm tắt, thẻ lịch sử, khối dưới. Chỉ chạy khi mount; đổi kỳ không mount lại. Đổi người thân thì mount lại (dữ liệu khác), chạy lại là đúng.

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/reports.ts` | Đếm theo ngày; `daySummary`, `adherenceMessage`, `dayLine`, `doseDetail`, `chartIndex`, `INTAKE_STATUS_LABEL`; bỏ `reportWeeks` | 1, 5 |
| `scripts/check-reports.mjs` | Check cho hàm mới; bỏ assert `reportWeeks` | 1, 5 |
| `src/constants/theme.ts` | Token `pending*`; `ReportLayout` mới; `Segmented` | 2, 5 |
| `src/components/status-pill.tsx` | Tone `pending` | 2 |
| `src/components/icon.tsx` | Icon `priority-high`, `remove` | 2 |
| `src/components/themed-text.tsx` | Export `textStyles` để chữ animated dùng chung cỡ | 2 |
| `src/components/segmented-control.tsx` | Thanh trượt + chữ đổi màu mượt | 2 |
| `src/hooks/use-count-up.ts` | **Mới.** Số chạy từ giá trị đang hiện tới đích | 3 |
| `src/components/adherence-summary.tsx` | **Mới.** Donut + câu trạng thái + lưới 2×2 | 3 |
| `src/app/(app)/(tabs)/reports.tsx` | Đọc 30 ngày một lần; bố cục mới; skeleton; tách `AppointmentCounts` | 3, 4, 5 |
| `src/components/day-sheet.tsx` | **Mới.** Bottom sheet chi tiết ngày | 4 |
| `src/components/week-timeline.tsx` | **Mới.** Dải 7 ngày | 4 |
| `src/components/adherence-bars.tsx` | **Mới.** Biểu đồ 30 cột | 5 |
| `docs/design/README.md`, `AGENTS.md` | Spec Báo cáo mới; dòng `check:reports` | 6 |

---

### Task 1: Quy tắc thuần

**Files:**
- Modify: `src/utils/reports.ts`
- Test: `scripts/check-reports.mjs`

**Interfaces:**
- Produces:
  - `type ReportCounts = { taken: number; missed: number; skipped: number; pending: number; total: number; warning: boolean; percentage: number | undefined }`
  - `type ReportDay = ReportCounts & { start: number; intakes: MedicationIntake[] }`; `buildMedicationReport(...).days` có kiểu `ReportDay[]` (thêm số đếm từng ngày).
  - `type DaySummary = 'none' | 'missed' | 'skipped' | 'pending' | 'all'`; `daySummary(day): DaySummary`
  - `adherenceMessage(report: { percentage: number | undefined; warning: boolean }): string`
  - `dayLine(day: ReportDay-like): string`
  - `doseDetail(intake: MedicationIntake): string`
  - `chartIndex(x: number, width: number, count: number): number`
  - `INTAKE_STATUS_LABEL: Record<IntakeStatus, string>`

- [x] **Step 1: Viết check trước.** Sửa dòng import đầu `scripts/check-reports.mjs` thành:

```js
import { adherenceMessage, appointmentReportRange, buildMedicationReport, chartIndex, daySummary, dayLine, doseDetail, exceptionsByMedication, INTAKE_STATUS_LABEL, REPORT_MAX_PAGES, reportBounds, reportWeeks } from '../src/utils/reports.ts';
```

Thêm vào cuối file:

```js
// Per-day counts, the 7-day marks, the wording and the chart's touch mapping.
const dayItems = [
  intake('d-taken', 'TAKEN', { scheduledAt: new Date(2026, 10, 2, 8).toISOString(), takenAt: new Date(2026, 10, 2, 8, 12).toISOString() }),
  intake('d-missed', 'MISSED', { scheduledAt: new Date(2026, 10, 2, 20).toISOString() }),
  intake('d-pending', 'PENDING', { scheduledAt: new Date(2026, 10, 3, 9).toISOString() }),
];
const daily = buildMedicationReport(dayItems, start, end);
const nov2 = daily.days.find((day) => day.start === new Date(2026, 10, 2).getTime());
const nov3 = daily.days.find((day) => day.start === new Date(2026, 10, 3).getTime());
assert.deepEqual([nov2.taken, nov2.missed, nov2.total, nov2.percentage, nov2.warning], [1, 1, 2, 50, true]);
assert.deepEqual([nov3.pending, nov3.total, nov3.percentage, nov3.warning], [1, 0, undefined, false]);
assert.equal(daySummary(nov2), 'missed');
assert.equal(daySummary(nov3), 'pending');
assert.equal(daySummary(daily.days[0]), 'none');
assert.equal(daySummary({ intakes: [1, 2, 3], missed: 0, skipped: 1, pending: 1 }), 'skipped');
assert.equal(daySummary({ intakes: [1], missed: 0, skipped: 0, pending: 0 }), 'all');
assert.equal(adherenceMessage({ percentage: undefined, warning: false }), 'Chưa có liều nào để tính trong kỳ này.');
assert.equal(adherenceMessage({ percentage: 85, warning: false }), 'Uống thuốc đều đặn trong kỳ.');
assert.equal(adherenceMessage({ percentage: 80, warning: true }), 'Dưới 80%: cần nhắc uống thuốc đúng giờ hơn.');
assert.equal(dayLine(nov2), '50% • 1/2 liều đã uống');
assert.equal(dayLine(nov3), '1 liều đang chờ, chưa tính');
assert.equal(dayLine(daily.days[0]), 'Không có liều theo lịch');
assert.equal(doseDetail(dayItems[0]), 'Uống lúc 08:12');
assert.equal(doseDetail(intake('t', 'TAKEN', { takenAt: null })), 'Đã uống');
assert.equal(doseDetail(intake('s', 'SKIPPED', { resolvedAt: new Date(2026, 10, 2, 8, 40).toISOString(), notes: 'Mẹ mệt' })), 'Bỏ qua lúc 08:40 • Mẹ mệt');
assert.equal(doseDetail(intake('s2', 'SKIPPED', { resolvedAt: null, notes: null })), 'Đã bỏ qua');
assert.equal(doseDetail(dayItems[1]), 'Không ghi nhận đã uống');
assert.equal(doseDetail(dayItems[2]), 'Chưa ghi nhận');
assert.equal(chartIndex(0, 300, 30), 0);
assert.equal(chartIndex(15, 300, 30), 1);
assert.equal(chartIndex(299.9, 300, 30), 29);
assert.equal(chartIndex(-5, 300, 30), 0);
assert.equal(chartIndex(350, 300, 30), 29);
assert.equal(chartIndex(10, 0, 30), 29, 'Before layout, the chart points at today');
assert.equal(INTAKE_STATUS_LABEL.PENDING, 'Đang chờ');
console.log('Reports: day counts, day marks, wording and chart touch PASS');
```

- [x] **Step 2: Chạy, thấy lỗi.**

Run: `npm run check:reports`
Expected: FAIL, `SyntaxError: The requested module '../src/utils/reports.ts' does not provide an export named 'adherenceMessage'`.

- [x] **Step 3: Viết code.** Trong `src/utils/reports.ts`:

Sửa dòng import type đầu file:

```ts
import type { AppointmentStatus, IntakeStatus, MedicationIntake } from '@/services/api';
```

Thay hàm `counts` và vòng `days` trong `buildMedicationReport`:

```ts
export type ReportCounts = {
  taken: number; missed: number; skipped: number; pending: number; total: number;
  warning: boolean; percentage: number | undefined;
};
export type ReportDay = ReportCounts & { start: number; intakes: MedicationIntake[] };

function counts(intakes: MedicationIntake[]): ReportCounts {
  const taken = intakes.filter((item) => item.status === 'TAKEN').length;
  const missed = intakes.filter((item) => item.status === 'MISSED').length;
  const skipped = intakes.filter((item) => item.status === 'SKIPPED').length;
  const pending = intakes.filter((item) => item.status === 'PENDING').length;
  const total = taken + missed + skipped;
  return { taken, missed, skipped, pending, total, warning: total > 0 && taken * 100 < total * 80,
    percentage: total ? Math.round(taken / total * 100) : undefined };
}
```

```ts
  const days: ReportDay[] = [];
  for (let cursor = start; cursor < end;) {
    const date = new Date(cursor);
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const intakes = ordered.filter((item) => {
      const at = Date.parse(item.scheduledAt);
      return at >= cursor && at < next;
    });
    days.push({ start: cursor, intakes, ...counts(intakes) });
    cursor = next;
  }
```

Thêm sau `reportWeeks` (giữ `reportWeeks` tới Task 5):

```ts
// Repeated from format.ts: Node runs this file as it is and tsc refuses `.ts` import paths.
const pad = (value: number) => String(value).padStart(2, '0');
const timeOf = (iso: string) => {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const INTAKE_STATUS_LABEL: Record<IntakeStatus, string> = {
  TAKEN: 'Đã uống', MISSED: 'Bị lỡ', SKIPPED: 'Bỏ qua', PENDING: 'Đang chờ', CANCELLED: 'Đã hủy',
};

export type DaySummary = 'none' | 'missed' | 'skipped' | 'pending' | 'all';

/** One mark per day in the 7-day timeline: what most needs attention first, then "all taken". */
export function daySummary(day: { intakes: readonly unknown[]; missed: number; skipped: number; pending: number }): DaySummary {
  if (!day.intakes.length) return 'none';
  if (day.missed) return 'missed';
  if (day.skipped) return 'skipped';
  if (day.pending) return 'pending';
  return 'all';
}

/** The short sentence beside the donut. The 80% line is the report's existing warning rule. */
export function adherenceMessage(report: { percentage: number | undefined; warning: boolean }) {
  if (report.percentage === undefined) return 'Chưa có liều nào để tính trong kỳ này.';
  return report.warning ? 'Dưới 80%: cần nhắc uống thuốc đúng giờ hơn.' : 'Uống thuốc đều đặn trong kỳ.';
}

/** The selected bar's line in the 30-day chart. A day with only pending doses has no rate yet. */
export function dayLine(day: { intakes: readonly unknown[] } & ReportCounts) {
  if (day.percentage !== undefined) return `${day.percentage}% • ${day.taken}/${day.total} liều đã uống`;
  return day.intakes.length ? `${day.pending} liều đang chờ, chưa tính` : 'Không có liều theo lịch';
}

/** What really happened to a dose, under its name in the day sheet. */
export function doseDetail(intake: MedicationIntake) {
  if (intake.status === 'TAKEN') return intake.takenAt ? `Uống lúc ${timeOf(intake.takenAt)}` : 'Đã uống';
  if (intake.status === 'SKIPPED') {
    return [intake.resolvedAt ? `Bỏ qua lúc ${timeOf(intake.resolvedAt)}` : 'Đã bỏ qua', intake.notes].filter(Boolean).join(' • ');
  }
  return intake.status === 'MISSED' ? 'Không ghi nhận đã uống' : 'Chưa ghi nhận';
}

/** The column under a finger at `x` across a chart `width` wide with `count` equal columns. */
export function chartIndex(x: number, width: number, count: number) {
  if (width <= 0) return count - 1;
  return Math.min(count - 1, Math.max(0, Math.floor(x / width * count)));
}
```

- [x] **Step 4: Chạy lại.**

Run: `npm run check:reports`
Expected: bốn dòng `PASS`, dòng cuối `Reports: day counts, day marks, wording and chart touch PASS`.

**Kiểm tra (Task 1):** `npm run check:reports`, `npx tsc --noEmit`, `npx expo lint`. `reports.tsx` chưa đổi nên vẫn chạy như cũ.

Commit message đề xuất:

```text
feat(reports): add day counts and wording for the adherence redesign
```

---

### Task 2: Token, pill, icon và segment trượt

**Files:**
- Modify: `src/constants/theme.ts`, `src/components/status-pill.tsx`, `src/components/icon.tsx`, `src/components/themed-text.tsx`, `src/components/segmented-control.tsx`

**Interfaces:**
- Produces: theme color `pending`, `pendingSoft`, `onPendingSoft`; `ReportLayout` (bảng dưới); `Segmented = { duration, labelDuration }`; `PillTone` có `'pending'`; `IconName` có `'priority-high'`, `'remove'`; `export const textStyles` trong `themed-text.tsx`.

- [x] **Step 1: Token.** Trong `Colors.light`, sau `neutralSoft`:

```ts
    // "Đang chờ" in the report: a dose not yet recorded, which is not a missed one.
    pending: '#667D89',
    pendingSoft: '#E9EFF2',
    onPendingSoft: '#3F5562',
```

Trong `Colors.dark`, sau `neutralSoft`:

```ts
    pending: '#A3B8C4',
    pendingSoft: '#24394F',
    onPendingSoft: '#CFDDE6',
```

Thay dòng `ReportLayout` bằng:

```ts
/** The Reports tab (docs/superpowers/plans/2026-11-23-reports-adherence.md). Durations are ms. */
export const ReportLayout = {
  cellHeight: 14, cellRadius: 4, // the old dose grid; removed in Task 5
  touchTarget: 44, metricSize: 44, metricLine: 52,
  donut: 128, donutStroke: 14, donutValue: 32, donutValueLine: 38,
  statMinHeight: 72, statMark: 10, statMarkRadius: 3, statValue: 24, statValueLine: 30,
  dayMark: 32, dayMarkIcon: 18, legendMark: 18, legendIcon: 12, todayDot: 4, pressedScale: 0.98, pressedOpacity: 0.85,
  chartHeight: 132, barGap: 3, barRadius: 3, emptyBar: 4, target: 80, targetDash: 4, dimmed: 0.42, ring: 2,
  skeletonWeek: 96, skeletonMonth: 200, sheetMaxHeight: '82%' as const, dismissDistance: 110, dismissVelocity: 0.6,
  countDuration: 420, donutDuration: 700, pressDuration: 120, paneDuration: 180, heightDuration: 300,
  dayStagger: 35, dayDuration: 220, dayRise: 5, barStagger: 8, barDuration: 400, selectDuration: 160,
  sheetOpen: 340, sheetClose: 240,
} as const;

/** The sliding thumb of SegmentedControl. Durations are ms. */
export const Segmented = { duration: 220, labelDuration: 180 } as const;
```

- [x] **Step 2: Pill và icon.** `status-pill.tsx`: thêm `'pending'` vào `PillTone` và `pending: { background: 'pendingSoft', text: 'onPendingSoft' },` vào `TONES`. `icon.tsx`, sau `check`:

```ts
  'priority-high': { ios: 'exclamationmark', android: 'priority_high', web: 'priority_high' },
  remove: { ios: 'minus', android: 'remove', web: 'remove' },
```

- [x] **Step 3: `textStyles`.** Trong `themed-text.tsx` đổi `const styles = StyleSheet.create({` thành `export const textStyles = StyleSheet.create({` và `styles[type]` thành `textStyles[type]`. (Chữ trong segment là `Animated.Text` nên cần cỡ chữ của `caption`.)

- [x] **Step 4: Segment trượt.** Thay toàn bộ `src/components/segmented-control.tsx`:

```tsx
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { textStyles } from '@/components/themed-text';
import { Fonts, Radius, Segmented, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SegmentedControlProps<T extends string> = {
  /** What the screen reader calls the group, e.g. "Loại lịch". */
  label: string;
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
};

/** Switches between views of one screen: Thuốc / Lịch khám, 7 ngày / 30 ngày. A white thumb slides to the pick. */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const slot = width ? (width - Spacing.one * (options.length + 1)) / options.length : 0;
  const x = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (!slot) return;
    const to = index * (slot + Spacing.one);
    // The first placement after layout is not a change the user made: no slide.
    if (!placed.current) { placed.current = true; x.set(to); return; }
    x.set(withTiming(to, { duration: Segmented.duration, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }));
  }, [index, slot, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
      {slot ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { width: slot, backgroundColor: theme.surface, boxShadow: cardShadow(theme.shadow) }, thumb]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        const color = selected ? theme.primary : theme.textSecondary;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.segment, pressed && styles.pressed]}>
            {option.icon ? <Icon name={option.icon} color={color} /> : null}
            <Animated.Text
              style={[
                textStyles.caption, styles.label, { color },
                !reduced && { transitionProperty: 'color', transitionDuration: Segmented.labelDuration },
              ]}>
              {option.label}
            </Animated.Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', gap: Spacing.one, padding: Spacing.one, borderRadius: Radius.button },
  thumb: { position: 'absolute', top: Spacing.one, bottom: Spacing.one, left: Spacing.one, borderRadius: Radius.input },
  segment: {
    flex: 1, flexDirection: 'row', gap: Spacing.one, minHeight: 44,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: Spacing.two, borderRadius: Radius.input,
  },
  pressed: { opacity: 0.7 },
  label: { fontFamily: Fonts.medium, textAlign: 'center' },
});
```

Nếu `transitionProperty: 'color'` báo lỗi kiểu trên `Animated.Text`, đọc docs CSS transitions của Reanimated 4; nếu không hỗ trợ màu chữ, bỏ hai thuộc tính transition (chữ đổi màu tức thì), ghi lại trong báo cáo task.

**Kiểm tra (Task 2):** `npx tsc --noEmit`, `npx expo lint`, `npm run check:reports`. Trên emulator: tab Báo cáo và tab Lịch trình, bấm qua lại segment, thanh trắng trượt khoảng 220 ms, không nhảy khi màn vừa mở; xoay `adb shell settings put global transition_animation_scale 0`, mở lại app, thanh đổi chỗ tức thì; đặt lại `1`. Light và dark.

```text
feat(theme): add pending tokens and a sliding segmented control
```

---

### Task 3: Đọc 30 ngày một lần, thẻ tóm tắt, skeleton

**Files:**
- Create: `src/hooks/use-count-up.ts`, `src/components/adherence-summary.tsx`
- Modify: `src/app/(app)/(tabs)/reports.tsx`

**Interfaces:**
- Consumes: `ReportCounts`, `ReportDay`, `adherenceMessage` (Task 1); `ReportLayout`, `pending*` (Task 2).
- Produces: `useCountUp(target: number, duration: number): [SharedValue<number>, number]`; `<AdherenceSummary report={ReportCounts} />`; trong `reports.tsx`: `type Period = '7' | '30'`, component `Report`, `AppointmentCounts`, `ReportSkeleton`, style `card`, biến `smooth` (`LinearTransition`).

- [x] **Step 1: Hook `src/hooks/use-count-up.ts`.**

```ts
import { useEffect, useState } from 'react';
import { Easing, ReduceMotion, useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Moves a number from what is on screen to `target` (ease-out, no overshoot). Returns the shared
 * value, for drawings, and its rounded value, for text, so both stay in step. A new target starts
 * from where the running animation is; under "reduce motion" the target shows at once.
 */
export function useCountUp(target: number, duration: number): [SharedValue<number>, number] {
  const value = useSharedValue(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    value.set(withTiming(target, { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }));
  }, [target, duration, value]);

  useAnimatedReaction(() => Math.round(value.get()), (now, before) => {
    if (now !== before) scheduleOnRN(setShown, now);
  });

  return [value, shown];
}
```

- [x] **Step 2: Component `src/components/adherence-summary.tsx`.**

```tsx
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, ReportLayout, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useCountUp } from '@/hooks/use-count-up';
import { useTheme } from '@/hooks/use-theme';
import { adherenceMessage, type ReportCounts } from '@/utils/reports';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RADIUS = (ReportLayout.donut - ReportLayout.donutStroke) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STATS: { key: 'taken' | 'missed' | 'skipped' | 'pending'; label: string; color: ThemeColor }[] = [
  { key: 'taken', label: 'Đã uống', color: 'primary' },
  { key: 'missed', label: 'Bị lỡ', color: 'warning' },
  { key: 'skipped', label: 'Bỏ qua', color: 'outline' },
  { key: 'pending', label: 'Đang chờ', color: 'pending' },
];

/** The adherence card: donut, doses taken, one sentence, then the four counts. Numbers move from their last values. */
export function AdherenceSummary({ report }: { report: ReportCounts }) {
  const theme = useTheme();
  const [progress, shown] = useCountUp(report.percentage ?? 0, ReportLayout.donutDuration);
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.get() / 100),
    strokeOpacity: progress.get() < 0.5 ? 0 : 1,
  }));
  const none = report.percentage === undefined;
  const tone: ThemeColor = none ? 'textSecondary' : report.warning ? 'warningStrong' : 'primary';

  return (
    <ThemedView type="surface" style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <ThemedText type="overline" themeColor="textSecondary">Tuân thủ uống thuốc</ThemedText>
      <View style={styles.top}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={none ? 'Tuân thủ: chưa có dữ liệu' : `Tuân thủ ${report.percentage}%, ${report.taken} trên ${report.total} liều đã uống`}
          style={styles.donut}>
          <Svg width={ReportLayout.donut} height={ReportLayout.donut} style={styles.rotate}>
            <Circle cx={ReportLayout.donut / 2} cy={ReportLayout.donut / 2} r={RADIUS} fill="none"
              stroke={theme.backgroundSelected} strokeWidth={ReportLayout.donutStroke} />
            <AnimatedCircle cx={ReportLayout.donut / 2} cy={ReportLayout.donut / 2} r={RADIUS} fill="none"
              stroke={report.warning ? theme.warning : theme.primary} strokeWidth={ReportLayout.donutStroke}
              strokeLinecap="round" strokeDasharray={CIRCUMFERENCE} animatedProps={arc} />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.center]}>
            <ThemedText themeColor={tone} style={styles.value}>{none ? '—' : `${shown}%`}</ThemedText>
          </View>
        </View>
        <View style={styles.text}>
          <ThemedText type="label">{report.total ? `${report.taken}/${report.total} liều đã uống` : 'Chưa có dữ liệu'}</ThemedText>
          <ThemedText type="caption" themeColor={tone}>{adherenceMessage(report)}</ThemedText>
          {report.pending ? <ThemedText type="micro" themeColor="textSecondary">Chưa tính {report.pending} liều đang chờ.</ThemedText> : null}
        </View>
      </View>
      <View style={styles.grid}>
        {STATS.map((stat) => <Stat key={stat.key} value={report[stat.key]} label={stat.label} color={theme[stat.color]} />)}
      </View>
    </ThemedView>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  const theme = useTheme();
  const [, shown] = useCountUp(value, ReportLayout.countDuration);
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat, { backgroundColor: theme.background }]}>
      <View style={styles.statRow}>
        <View style={[styles.mark, { backgroundColor: color }]} />
        <ThemedText style={styles.statValue}>{shown}</ThemedText>
      </View>
      <ThemedText type="caption" themeColor="textSecondary">{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  donut: { width: ReportLayout.donut, height: ReportLayout.donut },
  rotate: { transform: [{ rotate: '-90deg' }] },
  center: { alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: Fonts.bold, fontSize: ReportLayout.donutValue, lineHeight: ReportLayout.donutValueLine, fontVariant: ['tabular-nums'] },
  text: { flex: 1, minWidth: 0, gap: Spacing.one },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
  stat: { flexBasis: '45%', flexGrow: 1, minHeight: ReportLayout.statMinHeight, padding: Spacing.twoHalf, borderRadius: Radius.button, gap: Spacing.half },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  mark: { width: ReportLayout.statMark, height: ReportLayout.statMark, borderRadius: ReportLayout.statMarkRadius },
  statValue: { fontFamily: Fonts.bold, fontSize: ReportLayout.statValue, lineHeight: ReportLayout.statValueLine, fontVariant: ['tabular-nums'] },
});
```

- [x] **Step 3: Sửa `reports.tsx`.** Thay toàn bộ file bằng phiên bản dưới. So với bản cũ: `Report` chỉ mount lại khi đổi người thân, đọc liều 30 ngày rồi tính kỳ đang chọn; đếm lịch khám tách thành `AppointmentCounts` (mount lại theo kỳ); lưới liều cũ chuyển nguyên vào `DoseGrid` trong thẻ "Lịch sử uống thuốc" (Task 4–5 thay); skeleton theo bố cục mới.

```tsx
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { AdherenceSummary } from '@/components/adherence-summary';
import { ElderTab } from '@/components/elder-tab';
import { Enter } from '@/components/enter';
import { ErrorNotice } from '@/components/error-notice';
import { ListCard, ListRow } from '@/components/list-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Radius, ReportLayout, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import { getAppointments, getElderIntakes, type AppointmentStatus, type ElderProfile, type MedicationIntake } from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { dayMonth, timeOf, weekdayShort } from '@/utils/format';
import { PAGE_SIZE, readDoses } from '@/utils/intakes';
import { appointmentReportRange, buildMedicationReport, exceptionsByMedication, INTAKE_STATUS_LABEL, REPORT_MAX_PAGES, reportBounds, reportWeeks, type ReportDay } from '@/utils/reports';

type Period = '7' | '30';
const STATUS_LABELS = { SCHEDULED: 'Sắp tới', COMPLETED: 'Đã khám', CANCELLED: 'Đã hủy' } as const;
const TONES: Record<MedicationIntake['status'], ThemeColor> = {
  TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'outline', PENDING: 'backgroundSelected', CANCELLED: 'neutralSoft',
};
// Cards below a growing or shrinking card slide to their new place instead of jumping.
const smooth = LinearTransition.duration(ReportLayout.heightDuration).reduceMotion(ReduceMotion.System);

export default function ReportsScreen() {
  const [period, setPeriod] = useState<Period>('7');
  const [clock, setClock] = useState(() => Date.now());
  const focused = useIsFocused();
  const bottom = useTabContentInset();
  useEffect(() => {
    if (!focused) return;
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      const now = new Date();
      setClock(now.getTime());
      const end = reportBounds(7, now).end;
      clearTimeout(timer);
      timer = setTimeout(update, Math.max(1, end - Date.now()));
    }
    // Foreground and focus are external refresh events; preserve the selected reporting period.
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') update(); });
    const initial = setTimeout(update, 0);
    return () => { clearTimeout(initial); clearTimeout(timer); subscription.remove(); };
  }, [focused]);
  return <ElderTab>{(elder) => <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
    <ThemedText type="heading">Báo cáo</ThemedText>
    <Enter index={0}>
      <SegmentedControl label="Kỳ báo cáo" value={period} options={[{ value: '7', label: '7 ngày qua' }, { value: '30', label: '30 ngày qua' }]} onChange={setPeriod} />
    </Enter>
    <Report key={elder.id} elder={elder} period={period} revision={clock} />
  </ScrollView>}</ElderTab>;
}

function Report({ elder, period, revision }: { elder: ElderProfile; period: Period; revision: number }) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [items, setItems] = useState<MedicationIntake[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const month = reportBounds(30, new Date(revision));
  const range = reportBounds(period === '7' ? 7 : 30, new Date(revision));
  // One read covers both periods, so switching only recounts and the numbers move from their old values.
  useEffect(() => {
    if (!focused) return;
    let active = true;
    readDoses((page) => getElderIntakes(elder.id, {
      from: new Date(month.start).toISOString(), to: new Date(month.end).toISOString(), page, size: PAGE_SIZE,
    }), REPORT_MAX_PAGES).then(
      (found) => { if (active) { setItems(found); setError(undefined); } },
      (caught: unknown) => { if (active) { setItems(undefined); setError(caught instanceof Error && caught.message.startsWith('Không đọc đủ') ? caught.message : errorMessage(caught)); } },
    );
    return () => { active = false; };
  }, [focused, elder.id, month.start, month.end, revision, attempt]);
  const retry = () => { setError(undefined); setAttempt((value) => value + 1); };
  const data = items ? buildMedicationReport(items, range.start, range.end) : undefined;
  const exceptions = data ? exceptionsByMedication(data.exceptions) : undefined;
  const openMedication = (medicationId: string) => router.push({ pathname: '/elder/[id]/medications/[medicationId]', params: { id: elder.id, medicationId } });
  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }];
  return <>
    {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
    {!data && !error ? <ReportSkeleton period={period} /> : null}
    {data ? <>
      <Enter index={1}><AdherenceSummary report={data} /></Enter>
      <Enter index={2}>
        <Animated.View layout={smooth} style={card}>
          <View style={styles.historyHead}>
            <ThemedText type="cardTitle" accessibilityRole="header" style={styles.flex}>Lịch sử uống thuốc</ThemedText>
            <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(range.start))} – {dayMonth(new Date(range.end - 1))}</ThemedText>
          </View>
          <DoseGrid days={data.days} />
        </Animated.View>
      </Enter>
      <Enter index={3}>
        <Animated.View layout={smooth} style={styles.section}>
          <ThemedText type="cardTitle" accessibilityRole="header">Theo từng thuốc</ThemedText>
          <ListCard>{data.medications.length ? data.medications.map((item, index) => <Pressable key={item.medicationId} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.percentage === undefined ? 'Chưa có dữ liệu' : `${item.percentage}%`}`} onPress={() => openMedication(item.medicationId)} style={[styles.medication, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <View style={styles.metricRow}><ThemedText type="label" style={styles.flex}>{item.name}</ThemedText><ThemedText type="caption">{item.percentage === undefined ? '—' : `${item.percentage}%`}</ThemedText></View>
            <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}><View style={{ height: '100%', width: `${item.percentage ?? 0}%`, backgroundColor: item.warning ? theme.warning : theme.primary }} /></View>
          </Pressable>) : <ListRow title="Chưa có liều trong kỳ" />}</ListCard>
          <ThemedText type="cardTitle" accessibilityRole="header">Liều bị lỡ & bỏ qua</ThemedText>
          {exceptions?.sentence ? <ThemedText type="body" themeColor="textSecondary">{exceptions.sentence}</ThemedText> : null}
          <ListCard>{exceptions?.medications.length ? exceptions.medications.map((item, index) => <ListRow key={item.medicationId} divided={index > 0} title={item.name} subtitle={[[item.missed ? `${item.missed} lần bị lỡ` : '', item.skipped ? `${item.skipped} lần bỏ qua` : ''].filter(Boolean).join(', '), `gần nhất ${dayMonth(item.lastAt)} ${timeOf(item.lastAt)}`, item.lastNote].filter(Boolean).join(' • ')} onPress={() => openMedication(item.medicationId)} />) : <ListRow title="Không có liều bị lỡ hoặc bỏ qua trong kỳ" />}</ListCard>
        </Animated.View>
      </Enter>
    </> : null}
    <Animated.View layout={smooth} style={styles.section}>
      <AppointmentCounts key={range.start} elderId={elder.id} start={range.start} end={range.end} />
    </Animated.View>
  </>;
}

/** Appointments per status in the period. Remounted per period, so it shows its own skeleton while it reloads. */
function AppointmentCounts({ elderId, start, end }: { elderId: string; start: number; end: number }) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [counts, setCounts] = useState<Record<AppointmentStatus, number>>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all((['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map(async (status) => {
      const range = appointmentReportRange(status, { from: new Date(start).toISOString(), to: new Date(end).toISOString() });
      const page = await getAppointments(elderId, { status, ...range, size: 1 });
      return [status, page.totalElements] as const;
    })).then((found) => { if (active) { setCounts(Object.fromEntries(found) as Record<AppointmentStatus, number>); setError(undefined); } },
      (caught: unknown) => { if (active) { setCounts(undefined); setError(errorMessage(caught)); } });
    return () => { active = false; };
  }, [focused, elderId, start, end, attempt]);
  return <>
    <ThemedText type="cardTitle" accessibilityRole="header">Lịch khám</ThemedText>
    {error ? <ErrorNotice message={error} onRetry={() => { setError(undefined); setAttempt((value) => value + 1); }} /> : null}
    {!counts && !error ? <Skeleton width="100%" height={Spacing.six} radius={Radius.card} /> : null}
    {counts ? <View style={styles.appointments}>{(['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map((status) => <Pressable key={status} accessibilityRole="button" accessibilityLabel={`${STATUS_LABELS[status]}, ${counts[status]} lịch trong kỳ`} onPress={() => router.navigate({ pathname: '/schedule', params: { view: 'appointments', status, from: new Date(start).toISOString(), to: new Date(end).toISOString() } })} style={[styles.count, { backgroundColor: theme.surface, borderColor: theme.border }]}><ThemedText type="subheading" themeColor={status === 'SCHEDULED' ? 'primary' : 'text'}>{counts[status]}</ThemedText><ThemedText type="micro" themeColor="textSecondary">{STATUS_LABELS[status]}</ThemedText></Pressable>)}</View> : null}
  </>;
}

/** The final layout in grey: summary card (donut, three lines, four tiles), then the history card. */
function ReportSkeleton({ period }: { period: Period }) {
  const theme = useTheme();
  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
  return <View accessibilityLabel="Đang tải báo cáo" style={styles.section}>
    <View style={card}>
      <View style={styles.skeletonTop}>
        <Skeleton width={ReportLayout.donut} height={ReportLayout.donut} radius={ReportLayout.donut / 2} />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="60%" height={Spacing.three} />
          <Skeleton width="85%" height={Spacing.four} />
          <Skeleton width="90%" height={Spacing.three} />
        </View>
      </View>
      <View style={styles.skeletonGrid}>{[0, 1, 2, 3].map((key) => <View key={key} style={styles.skeletonTile}><Skeleton width="100%" height={ReportLayout.statMinHeight} radius={Radius.button} /></View>)}</View>
    </View>
    <View style={card}>
      <Skeleton width="45%" height={Spacing.four} />
      <Skeleton width="100%" height={period === '7' ? ReportLayout.skeletonWeek : ReportLayout.skeletonMonth} radius={Radius.button} />
    </View>
  </View>;
}

// ponytail: the old per-dose grid, kept until Tasks 4–5 replace it with the timeline and the chart.
function DoseGrid({ days }: { days: ReportDay[] }) {
  const theme = useTheme();
  return <>{reportWeeks(days).map((week) => <View key={week[0].start} style={styles.week}>{week.map((day) => <View key={day.start} style={styles.day} accessible accessibilityLabel={`${new Date(day.start).toLocaleDateString('vi-VN')}: ${day.intakes.map((item) => `${timeOf(item.scheduledAt)} ${item.medicationName} ${INTAKE_STATUS_LABEL[item.status]}`).join(', ') || 'Không có liều'}`}>
    <View style={styles.dayCells}>{day.intakes.map((item) => <View key={item.intakeId} style={[styles.cell, { backgroundColor: theme[TONES[item.status]], borderColor: theme.outline }, item.status === 'PENDING' && styles.pending]} />)}</View>
    <ThemedText type="micro" themeColor="textSecondary">{weekdayShort(new Date(day.start))}</ThemedText>
    <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(day.start))}</ThemedText>
  </View>)}{Array.from({ length: 7 - week.length }, (_, index) => <View key={`spacer-${index}`} style={styles.day} />)}</View>)}</>;
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.three },
  card: { padding: Spacing.three, gap: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  section: { gap: Spacing.three },
  historyHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  metricRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: Spacing.two },
  week: { flexDirection: 'row', gap: Spacing.two },
  day: { flexBasis: 0, flexGrow: 1, gap: Spacing.one, alignItems: 'stretch' },
  dayCells: { flex: 1, gap: Spacing.one },
  cell: { height: ReportLayout.cellHeight, borderRadius: ReportLayout.cellRadius },
  pending: { borderWidth: 1, borderStyle: 'dashed' },
  flex: { flex: 1 },
  medication: { minHeight: ReportLayout.touchTarget, padding: Spacing.three, gap: Spacing.two },
  bar: { height: Spacing.two, borderRadius: Radius.input, overflow: 'hidden' },
  appointments: { flexDirection: 'row', gap: Spacing.two },
  count: { flex: 1, minHeight: ReportLayout.touchTarget, alignItems: 'center', justifyContent: 'center', padding: Spacing.twoHalf, gap: Spacing.one, borderWidth: 1, borderRadius: Radius.card },
  skeletonTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  skeletonLines: { gap: Spacing.twoHalf },
  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  skeletonTile: { flexBasis: '45%', flexGrow: 1 },
});
```

**Kiểm tra (Task 3):** `npx tsc --noEmit`, `npx expo lint`, `npm run check:reports`. Trên emulator (cần người dùng đăng nhập): vào Báo cáo thấy skeleton đúng bố cục rồi thẻ tóm tắt; donut chạy từ 0 tới %, số liệu khớp bản cũ (so với commit trước: cùng %, cùng số liều). Bấm 30 ngày: **không có skeleton liều**, donut và 4 số chạy từ giá trị 7 ngày sang 30 ngày; bấm qua lại nhanh 5 lần: số dừng đúng giá trị kỳ cuối. Khối Lịch khám hiện skeleton riêng rồi số của kỳ mới. Tắt mạng rồi "Thử lại": `ErrorNotice` hiện, bật mạng bấm lại thì có dữ liệu. Light, dark, reduce motion (số hiện ngay).

```text
feat(reports): read 30 days once and add the adherence summary card
```

---

### Task 4: Dải 7 ngày và bottom sheet chi tiết

**Files:**
- Create: `src/components/day-sheet.tsx`, `src/components/week-timeline.tsx`
- Modify: `src/app/(app)/(tabs)/reports.tsx`

**Interfaces:**
- Consumes: `ReportDay`, `daySummary`, `DaySummary`, `doseDetail`, `INTAKE_STATUS_LABEL` (Task 1); `ReportLayout`, `pending*`, tone `pending`, icon `priority-high` / `remove` (Task 2); `Elly.sheetEasing`, `Elly.sheetRadius`, `Elly.handleWidth`, `Elly.handleHeight` (đã có).
- Produces: `<DaySheet day={ReportDay | undefined} onClose={() => void} />`; `<WeekTimeline days={ReportDay[]} selected={number | undefined} onOpen={(day: ReportDay) => void} />`.

- [x] **Step 1: `src/components/day-sheet.tsx`.**

```tsx
import { useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { Elly, Fonts, Radius, ReportLayout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IntakeStatus } from '@/services/api';
import { dayMonth, decimal, timeOf, weekdayLong } from '@/utils/format';
import { doseDetail, INTAKE_STATUS_LABEL, type ReportDay } from '@/utils/reports';

const PILL: Record<IntakeStatus, PillTone> = { TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'neutral', PENDING: 'pending', CANCELLED: 'neutral' };
const STATUSES = ['TAKEN', 'MISSED', 'SKIPPED', 'PENDING'] as const;
const reduceMotion = ReduceMotion.System;

/**
 * One day's doses from the report, read only. A transparent Modal whose sheet slides up; drag the
 * header down, tap the dim area, press Đóng or Back to close. The list scrolls on its own, and only
 * the header drags, so scrolling and dismissing never fight.
 */
export function DaySheet({ day, onClose }: { day?: ReportDay; onClose: () => void }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height);
  const startY = useRef(0);
  const startAt = useRef(0);

  useEffect(() => {
    if (!day) return;
    offset.set(height);
    offset.set(withTiming(0, { duration: ReportLayout.sheetOpen, easing: Easing.bezier(...Elly.sheetEasing), reduceMotion }));
  }, [day, height, offset]);

  const close = () => offset.set(withTiming(height, { duration: ReportLayout.sheetClose, easing: Easing.in(Easing.cubic), reduceMotion }, (finished) => {
    if (finished) scheduleOnRN(onClose);
  }));
  const settle = () => offset.set(withTiming(0, { duration: ReportLayout.sheetClose, reduceMotion }));

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [0, height], [1, 0], 'clamp') }));

  return (
    <Modal visible={day !== undefined} transparent animationType="none" onRequestClose={close}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={close} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {day ? (
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: theme.background }, sheet]}>
          <View
            onStartShouldSetResponder={() => true}
            onResponderGrant={(event) => { startY.current = event.nativeEvent.pageY; startAt.current = event.nativeEvent.timestamp; }}
            onResponderMove={(event) => offset.set(Math.max(0, event.nativeEvent.pageY - startY.current))}
            onResponderRelease={(event) => {
              const distance = event.nativeEvent.pageY - startY.current;
              const speed = distance / Math.max(1, event.nativeEvent.timestamp - startAt.current);
              if (distance > ReportLayout.dismissDistance || speed > ReportLayout.dismissVelocity) close(); else settle();
            }}
            onResponderTerminate={settle}
            style={[styles.head, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
            <View aria-hidden style={[styles.handle, { backgroundColor: theme.outline }]} />
            <View style={styles.headRow}>
              <View style={styles.flex}>
                <ThemedText type="cardTitle" accessibilityRole="header">
                  {weekdayLong(new Date(day.start))}, {dayMonth(new Date(day.start))}/{new Date(day.start).getFullYear()}
                </ThemedText>
                <View style={styles.chips}>
                  <StatusPill label={`${day.intakes.length} liều theo lịch`} tone="neutral" />
                  {STATUSES.map((status) => {
                    const count = day.intakes.filter((item) => item.status === status).length;
                    return count ? <StatusPill key={status} label={`${count} ${INTAKE_STATUS_LABEL[status].toLowerCase()}`} tone={PILL[status]} /> : null;
                  })}
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={close} style={styles.icon}>
                <Icon name="close" color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottom + Spacing.three }]}>
            {day.intakes.length ? day.intakes.map((item) => (
              <View key={item.intakeId} accessible style={[styles.dose, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <ThemedText type="label" themeColor={item.status === 'MISSED' ? 'warningStrong' : item.status === 'PENDING' ? 'pending' : item.status === 'TAKEN' ? 'primary' : 'textSecondary'} style={styles.time}>
                  {timeOf(item.scheduledAt)}
                </ThemedText>
                <View style={[styles.rule, { backgroundColor: theme.border }]} />
                <View style={styles.flex}>
                  <ThemedText type="label">{item.medicationName}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">{`${decimal(item.doseAmount)} ${item.doseUnit} • ${doseDetail(item)}`}</ThemedText>
                </View>
                <StatusPill label={INTAKE_STATUS_LABEL[item.status]} tone={PILL[item.status]} />
              </View>
            )) : <ThemedText type="body" themeColor="textSecondary" style={styles.empty}>Không có liều theo lịch trong ngày này.</ThemedText>}
          </ScrollView>
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: ReportLayout.sheetMaxHeight,
    borderTopLeftRadius: Elly.sheetRadius, borderTopRightRadius: Elly.sheetRadius, overflow: 'hidden',
  },
  head: { paddingTop: Spacing.two, paddingLeft: Spacing.three, paddingRight: Spacing.two, paddingBottom: Spacing.twoHalf, gap: Spacing.two, borderBottomWidth: 1 },
  handle: { alignSelf: 'center', width: Elly.handleWidth, height: Elly.handleHeight, borderRadius: Elly.handleHeight / 2 },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, marginTop: Spacing.two },
  icon: { width: ReportLayout.touchTarget, height: ReportLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.three, gap: Spacing.two },
  dose: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf, padding: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  time: { fontFamily: Fonts.bold, minWidth: Spacing.six - Spacing.three },
  rule: { width: 1, alignSelf: 'stretch' },
  flex: { flex: 1, minWidth: 0 },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
});
```

`minWidth: Spacing.six - Spacing.three` (48) giữ cột giờ thẳng hàng; nếu reviewer muốn token riêng, thêm `ReportLayout.timeColumn: 48`.

- [x] **Step 2: `src/components/week-timeline.tsx`.**

```tsx
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ReportLayout, Spacing, Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayMonth, weekdayLong, weekdayShort } from '@/utils/format';
import { daySummary, type DaySummary, type ReportDay } from '@/utils/reports';

const MARKS: Record<DaySummary, { icon?: IconName; label: string; legend?: string; fill: ThemeColor | 'transparent'; ink: ThemeColor; ring?: ThemeColor; dashed?: boolean }> = {
  all: { icon: 'check', label: 'uống đủ', legend: 'Uống đủ', fill: 'primary', ink: 'onPrimary' },
  missed: { icon: 'priority-high', label: 'có liều bị lỡ', legend: 'Có liều lỡ', fill: 'warningSoft', ink: 'warningStrong', ring: 'warning' },
  skipped: { icon: 'remove', label: 'có liều bỏ qua', legend: 'Có bỏ qua', fill: 'neutralSoft', ink: 'textSecondary', ring: 'outline' },
  pending: { icon: 'schedule', label: 'còn liều đang chờ', legend: 'Còn chờ', fill: 'pendingSoft', ink: 'pending', ring: 'pending', dashed: true },
  none: { label: 'không có liều', fill: 'transparent', ink: 'outline', ring: 'border' },
};

/** Seven day columns: weekday, date, one mark for the day and doses taken / scheduled. Tapping a day opens it. */
export function WeekTimeline({ days, selected, onOpen }: { days: ReportDay[]; selected?: number; onOpen: (day: ReportDay) => void }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return (
    <View style={styles.wrap}>
      <View style={styles.week}>
        {days.map((day, index) => {
          const date = new Date(day.start);
          const summary = daySummary(day);
          const today = index === days.length - 1;
          return (
            <Pressable
              key={day.start}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === day.start }}
              accessibilityLabel={`${weekdayLong(date)} ${dayMonth(date)}${today ? ', hôm nay' : ''}: ${MARKS[summary].label}, ${day.taken} trên ${day.intakes.length} liều đã uống`}
              accessibilityHint="Mở chi tiết ngày"
              onPress={() => onOpen(day)}
              style={styles.press}>
              {({ pressed }) => (
                <Animated.View
                  entering={reduced ? undefined : FadeInDown.duration(ReportLayout.dayDuration)
                    .delay(index * ReportLayout.dayStagger)
                    .withInitialValues({ opacity: 0, transform: [{ translateY: ReportLayout.dayRise }] })
                    .reduceMotion(ReduceMotion.System)}
                  style={[
                    styles.day,
                    selected === day.start && { backgroundColor: theme.backgroundSelected },
                    pressed && styles.pressed,
                    !reduced && { transitionProperty: ['backgroundColor', 'opacity', 'transform'], transitionDuration: ReportLayout.pressDuration },
                  ]}>
                  <ThemedText type="micro" themeColor="textSecondary">{weekdayShort(date)}</ThemedText>
                  <ThemedText type="micro">{dayMonth(date)}</ThemedText>
                  <DayMark summary={summary} size={ReportLayout.dayMark} icon={ReportLayout.dayMarkIcon} />
                  <ThemedText type="micro" themeColor="textSecondary">{day.intakes.length ? `${day.taken}/${day.intakes.length}` : '—'}</ThemedText>
                  <View style={[styles.dot, { backgroundColor: today ? theme.primary : 'transparent' }]} />
                </Animated.View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {(['all', 'missed', 'skipped', 'pending'] as const).map((summary) => (
          <View key={summary} style={styles.legendItem}>
            <DayMark summary={summary} size={ReportLayout.legendMark} icon={ReportLayout.legendIcon} />
            <ThemedText type="micro" themeColor="textSecondary">{MARKS[summary].legend}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

function DayMark({ summary, size, icon }: { summary: DaySummary; size: number; icon: number }) {
  const theme = useTheme();
  const mark = MARKS[summary];
  return (
    <View style={[
      { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
      { backgroundColor: mark.fill === 'transparent' ? 'transparent' : theme[mark.fill] },
      mark.ring && { borderWidth: 2, borderColor: theme[mark.ring], borderStyle: mark.dashed ? 'dashed' : 'solid' },
    ]}>
      {mark.icon ? <Icon name={mark.icon} size={icon} color={theme[mark.ink]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.twoHalf },
  week: { flexDirection: 'row', gap: Spacing.half },
  press: { flexBasis: 0, flexGrow: 1, minWidth: 0 },
  day: { minHeight: ReportLayout.touchTarget, alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.two, borderRadius: Radius.button },
  pressed: { opacity: ReportLayout.pressedOpacity, transform: [{ scale: ReportLayout.pressedScale }] },
  dot: { width: ReportLayout.todayDot, height: ReportLayout.todayDot, borderRadius: ReportLayout.todayDot / 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.one },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
```

Nếu `withInitialValues` hoặc `transitionProperty` dạng mảng không có trong Reanimated đã cài, xem docs; thay tương đương gần nhất (ví dụ `Keyframe` từ `{ opacity: 0, translateY: 5 }` tới `{ opacity: 1, translateY: 0 }`) và ghi lại.

- [x] **Step 3: Gắn vào `reports.tsx`.** Thêm import:

```tsx
import { DaySheet } from '@/components/day-sheet';
import { WeekTimeline } from '@/components/week-timeline';
```

Trong `Report`, sau `const [attempt, setAttempt] = useState(0);` thêm:

```tsx
  const [openDay, setOpenDay] = useState<ReportDay>();
```

Thay dòng `<DoseGrid days={data.days} />` bằng:

```tsx
          {period === '7'
            ? <WeekTimeline days={data.days} selected={openDay?.start} onOpen={setOpenDay} />
            : <DoseGrid days={data.days} />}
```

Ngay trước `</>` cuối của nhánh `{data ? <> … </> : null}` thêm:

```tsx
      <DaySheet day={openDay} onClose={() => setOpenDay(undefined)} />
```

**Kiểm tra (Task 4):** `npx tsc --noEmit`, `npx expo lint`, `npm run check:reports`. Trên emulator, 390 px, light và dark:
- 7 cột hiện so le khi vào màn hoặc khi chuyển từ 30 về 7; chạm một ngày: cột nền teal nhạt, sheet trượt lên khoảng 340 ms, nền mờ dần.
- Sheet: tiêu đề "Thứ n, dd/MM/yyyy", pill đếm, mỗi liều có giờ theo lịch, tên, liều + "Uống lúc HH:mm" / "Bỏ qua lúc…" / "Không ghi nhận đã uống" / "Chưa ghi nhận", pill trạng thái; ngày nhiều liều thì cuộn được.
- Đóng bằng: kéo tay nắm xuống (> 110 px hoặc vuốt nhanh), chạm nền mờ, nút Đóng (TalkBack đọc "Đóng"), nút Back. Kéo ít rồi thả: sheet về chỗ. Cuộn danh sách không làm sheet tụt.
- Dòng cuối sheet không bị thanh điều hướng hệ thống che (thử cả 3 nút và cử chỉ).
- Reduce motion (`transition_animation_scale 0`): sheet hiện và tắt ngay, không có trạng thái nửa chừng.
- So sheet và số trong sheet với màn Chi tiết thuốc của cùng ngày.

```text
feat(reports): add the 7-day timeline and the day detail sheet
```

---

### Task 5: Biểu đồ 30 ngày, chuyển kỳ mượt, dọn lưới cũ

**Files:**
- Create: `src/components/adherence-bars.tsx`
- Modify: `src/app/(app)/(tabs)/reports.tsx`, `src/utils/reports.ts`, `scripts/check-reports.mjs`, `src/constants/theme.ts`

**Interfaces:**
- Consumes: `ReportDay`, `chartIndex`, `dayLine` (Task 1); `ReportLayout` (Task 2); `DaySheet` qua `onOpen` (Task 4).
- Produces: `<AdherenceBars days={ReportDay[]} onOpen={(day: ReportDay) => void} />`.

- [x] **Step 1: `src/components/adherence-bars.tsx`.**

```tsx
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, Keyframe, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, ReportLayout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayMonth, weekdayLong } from '@/utils/format';
import { chartIndex, dayLine, type ReportDay } from '@/utils/reports';

const grow = (index: number) => new Keyframe({
  0: { transform: [{ scaleY: 0 }] },
  100: { transform: [{ scaleY: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(ReportLayout.barDuration).delay(index * ReportLayout.barStagger).reduceMotion(ReduceMotion.System);

/**
 * One bar per day, its height the day's rate, orange under 80%. Touch or drag across the chart to
 * pick a day (today at first); "Xem chi tiết" opens it. A day with no counted dose is an empty stub.
 */
export function AdherenceBars({ days, onOpen }: { days: ReportDay[]; onOpen: (day: ReportDay) => void }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState(days.length - 1);
  const [width, setWidth] = useState(0);
  const touch = useRef({ x: 0, y: 0 });
  const day = days[selected];
  const date = new Date(day.start);
  const today = selected === days.length - 1;
  const pick = (x: number) => setSelected(chartIndex(x, width, days.length));
  const targetY = ReportLayout.chartHeight * (1 - ReportLayout.target / 100);

  return (
    <View style={styles.wrap}>
      <Animated.View key={selected} entering={reduced ? undefined : FadeIn.duration(ReportLayout.selectDuration)} style={styles.info}>
        <View style={styles.flex} accessibilityLiveRegion="polite">
          <ThemedText type="label">{weekdayLong(date)}, {dayMonth(date)}{today ? ' • Hôm nay' : ''}</ThemedText>
          <ThemedText type="caption" themeColor={day.warning ? 'warningStrong' : 'textSecondary'}>{dayLine(day)}</ThemedText>
        </View>
        {day.intakes.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${weekdayLong(date)} ${dayMonth(date)}`} onPress={() => onOpen(day)}
            style={({ pressed }) => [styles.more, { backgroundColor: theme.backgroundSelected }, pressed && styles.pressed]}>
            <ThemedText type="caption" themeColor="primary" style={styles.moreText}>Xem chi tiết</ThemedText>
          </Pressable>
        ) : null}
      </Animated.View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Tỷ lệ uống thuốc theo ngày"
        accessibilityValue={{ text: `${weekdayLong(date)} ${dayMonth(date)}: ${dayLine(day)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => setSelected((index) => Math.min(days.length - 1, Math.max(0, index + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        // The bars ignore touches, so locationX is measured from the chart's left edge. A tap (on
        // release) or a sideways drag picks a day; a vertical drag is handed to the ScrollView, which
        // ends this gesture without a release, so scrolling past the chart leaves the pick alone.
        onStartShouldSetResponder={() => true}
        onResponderGrant={(event) => { touch.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }; }}
        onResponderMove={(event) => {
          const dx = Math.abs(event.nativeEvent.pageX - touch.current.x);
          if (dx > Math.abs(event.nativeEvent.pageY - touch.current.y)) pick(event.nativeEvent.locationX);
        }}
        onResponderRelease={(event) => pick(event.nativeEvent.locationX)}
        onResponderTerminationRequest={() => true}
        style={styles.chart}>
        <View pointerEvents="none" style={styles.bars}>
          {days.map((item, index) => {
            const empty = item.percentage === undefined;
            const height = empty ? ReportLayout.emptyBar : Math.max(ReportLayout.emptyBar, (item.percentage ?? 0) / 100 * ReportLayout.chartHeight);
            return (
              <Animated.View
                key={item.start}
                entering={reduced ? undefined : grow(index)}
                style={[
                  styles.bar,
                  { height, opacity: index === selected ? 1 : ReportLayout.dimmed },
                  empty
                    ? { borderWidth: 1, borderColor: theme.outline }
                    : { backgroundColor: item.warning ? theme.warning : theme.primary },
                  index === selected && { outlineWidth: ReportLayout.ring, outlineColor: theme.text, outlineOffset: 1 },
                  !reduced && { transitionProperty: 'opacity', transitionDuration: ReportLayout.selectDuration },
                ]}
              />
            );
          })}
        </View>
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Line x1={0} x2="100%" y1={targetY} y2={targetY} stroke={theme.outline} strokeWidth={1} strokeDasharray={[ReportLayout.targetDash, ReportLayout.targetDash]} />
        </Svg>
        <ThemedText type="micro" themeColor="textSecondary" pointerEvents="none" style={[styles.targetLabel, { top: targetY - Spacing.four + Spacing.one, backgroundColor: theme.surface }]}>
          {ReportLayout.target}%
        </ThemedText>
      </View>
      <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(days[0].start))}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(days[Math.floor(days.length / 2)].start))}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">Hôm nay</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  info: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf, minHeight: ReportLayout.touchTarget + Spacing.two },
  flex: { flex: 1, minWidth: 0 },
  more: { minHeight: ReportLayout.touchTarget, paddingHorizontal: Spacing.twoHalf, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: Fonts.medium },
  pressed: { opacity: ReportLayout.pressedOpacity, transform: [{ scale: ReportLayout.pressedScale }] },
  chart: { height: ReportLayout.chartHeight },
  bars: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'flex-end', gap: ReportLayout.barGap },
  bar: { flexBasis: 0, flexGrow: 1, borderTopLeftRadius: ReportLayout.barRadius, borderTopRightRadius: ReportLayout.barRadius, transformOrigin: 'bottom' },
  targetLabel: { position: 'absolute', right: 0, paddingLeft: Spacing.one },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
```

Tổng thời gian mọc: 29 × 8 + 400 = 632 ms (brief ≤ 650). Nếu `outline*` không vẽ trên Android của bản build, đổi cột đang chọn sang `borderWidth: ReportLayout.ring, borderColor: theme.text` và ghi lại.

- [x] **Step 2: Chuyển kỳ mượt trong `reports.tsx`.** Thêm import `AdherenceBars` và `FadeIn` (`import Animated, { FadeIn, LinearTransition, ReduceMotion } from 'react-native-reanimated';`). Thay khối ba dòng `{period === '7' ? … : <DoseGrid … />}` của Task 4 bằng:

```tsx
          <Animated.View key={period} entering={FadeIn.duration(ReportLayout.paneDuration).reduceMotion(ReduceMotion.System)}>
            {period === '7'
              ? <WeekTimeline days={data.days} selected={openDay?.start} onOpen={setOpenDay} />
              : <AdherenceBars days={data.days} onOpen={setOpenDay} />}
          </Animated.View>
```

`key={period}` làm pane mount lại khi đổi kỳ, nên ô ngày / cột chỉ chạy hiệu ứng vào khi đổi kỳ, không chạy khi chọn ngày. Card cha có `layout={smooth}` lo chiều cao.

- [x] **Step 3: Dọn lưới cũ.** Trong `reports.tsx` xóa hàm `DoseGrid`, hằng `TONES`, các style `week`, `day`, `dayCells`, `cell`, `pending`, và import không còn dùng (`reportWeeks`, `INTAKE_STATUS_LABEL`, `weekdayShort`, `type ThemeColor` nếu lint báo). Trong `src/utils/reports.ts` xóa `reportWeeks` và comment của nó. Trong `scripts/check-reports.mjs` xóa `reportWeeks` khỏi import và ba dòng:

```js
const thirty = reportBounds(30, now);
const weeks = reportWeeks(buildMedicationReport([], thirty.start, thirty.end).days);
assert.deepEqual(weeks.map((week) => week.length), [7, 7, 7, 7, 2]);
assert.equal(weeks.flat().length, 30);
```

thay bằng:

```js
const thirty = reportBounds(30, now);
assert.equal(buildMedicationReport([], thirty.start, thirty.end).days.length, 30);
```

và sửa chữ log `'Reports: counts, range boundaries, deduplication and vertical day groups PASS'` thành `'Reports: counts, range boundaries and deduplication PASS'`. Trong `theme.ts` xóa `cellHeight: 14, cellRadius: 4, // …` khỏi `ReportLayout` sau khi `rg "cellHeight|cellRadius" src` không còn kết quả.

**Kiểm tra (Task 5):** `npm run check:reports`, `npx tsc --noEmit`, `npx expo lint`, `rg "reportWeeks|DoseGrid|cellHeight" src scripts` (không còn kết quả). Trên emulator, 390 px, light và dark:
- Bấm "30 ngày qua": thanh segment trượt, thẻ lịch sử đổi chiều cao mượt (khối dưới trượt theo, không nhảy), cột mọc từ đáy so le, xong khoảng 0,65 giây; donut và số chạy về giá trị 30 ngày.
- Chạm một cột: dòng ngày + % đổi (mờ nhanh), cột chọn có viền, cột khác mờ đi; kéo ngang chọn liên tục; kéo dọc trên biểu đồ vẫn cuộn màn. "Xem chi tiết" mở đúng ngày đó trong sheet; ngày không có liều thì không có nút.
- Chiều cao cột khớp `dayLine` của ngày đó (đo một ngày 50%: cột cao bằng nửa biểu đồ).
- TalkBack trên biểu đồ: đọc "Tỷ lệ uống thuốc theo ngày", vuốt lên/xuống đổi ngày.
- Bấm 7/30 liên tục 10 lần: không treo, số dừng đúng kỳ cuối, không còn cột "ma".
- Reduce motion: mọi thứ hiện ngay ở trạng thái cuối.

```text
feat(reports): add the 30-day chart and smooth period switching
```

---

### Task 6: Tài liệu và nghiệm thu cuối

**Files:**
- Modify: `docs/design/README.md` (mục "Báo cáo (`Reports`)" và dòng `Reports` trong bảng route), `AGENTS.md` (danh sách check)

- [x] **Step 1: README.** Thay hai gạch đầu dòng đầu của mục "Báo cáo (`Reports`)" bằng:

```markdown
- Redesign 23/11/2026 (`docs/superpowers/plans/2026-11-23-reports-adherence.md`, mockup `docs/design/proposals/reports-adherence.html`): segment trượt 7/30 ngày; thẻ tóm tắt có donut (cam dưới 80%), "x/y liều đã uống", câu trạng thái, lưới Đã uống / Bị lỡ / Bỏ qua / Đang chờ (token `pending`); lịch sử 7 ngày là dải 7 cột với dấu tóm tắt ngày (lỡ → bỏ qua → còn chờ → uống đủ), 30 ngày là biểu đồ cột có vạch 80%, chạm chọn ngày, "Xem chi tiết" mở sheet; sheet chi tiết ngày chỉ đọc. Đọc liều 30 ngày một lần, kỳ 7 ngày tính từ đó. Tuân thủ = TAKEN / (TAKEN + MISSED + SKIPPED), không tính PENDING.
- Bên dưới giữ: theo từng thuốc (thanh ngang, cam khi dưới 80%), liều lỡ và bỏ qua gom theo thuốc (`exceptionsByMedication`), đếm lịch khám theo trạng thái.
```

Giữ nguyên gạch đầu dòng "Quyết định Reports ngày 03/11/2026" nhưng xóa câu "Kỳ30 dùng các nhóm tối đa7 ngày xếp dọc trong màn, không cuộn ngang." (lưới đó đã bỏ). Trong bảng route, cột cuối dòng `Reports` đổi thành "Đã nối API; redesign tuân thủ 23/11".

- [x] **Step 2: AGENTS.md.** Trong danh sách script check (mục "Commands"), thêm sau dòng `check:notifications`:

```markdown
  - `npm run check:reports` — report periods, adherence counts, day marks and wording (`scripts/check-reports.mjs`)
```

- [x] **Step 3: Nghiệm thu cuối** theo "Finish review of a built screen" trong `AGENTS.md`:
  - `npx expo lint`, `npx tsc --noEmit`, và mọi `npm run check:*` trong `package.json` đều pass.
  - So emulator với mockup ở 390 px, light và dark; ghi chỗ lệch.
  - Đủ trạng thái: skeleton, lỗi + "Thử lại", kỳ không có liều nào (donut "—", "Chưa có dữ liệu", 4 số 0, ngày rỗng, cột rỗng), tên thuốc dài xuống dòng trong sheet, tăng cỡ chữ hệ thống lên lớn nhất (dải 7 cột không tràn; nếu tràn, ghi lại để quyết định).
  - Trợ năng: TalkBack đọc từng ngày, nút Đóng, biểu đồ adjustable; vùng chạm ≥ 44.
  - Reduce motion bật/tắt (đặt lại `transition_animation_scale 1` sau khi thử).
  - Viewer (VIEWER) xem được báo cáo như OWNER (màn chỉ đọc, không có nút ghi nhận).

**Kiểm tra (Task 6):** như Step 3. Báo cáo mọi mục không kiểm được (ví dụ không có tài khoản VIEWER, không có máy iOS).

```text
docs(reports): record the adherence redesign
```

## Việc cần hỏi backend

Không có. Redesign chỉ dùng `GET /elder-profiles/{id}/medication-intakes` (kỳ 30 ngày, trong giới hạn 31 ngày) và `GET /appointments` như hiện tại. Nếu trong lúc làm thấy một lần đọc 30 ngày chạm `REPORT_MAX_PAGES`, ghi lại số liều quan sát được.

## Tự rà soát

- Brief §2 (4 section) → Task 2 (segment), 3 (thẻ tóm tắt), 4 (7 ngày + sheet), 5 (30 ngày). §3 chuyển động: segment Task 2; vào màn Task 3 (`Enter`); donut và số Task 3 (`useCountUp`, chạy từ giá trị cũ vì `Report` không mount lại khi đổi kỳ); ô ngày, sheet Task 4; cột, chuyển pane, chiều cao Task 5; reduce motion ở mọi task. §5 dữ liệu: Task 1 giữ quy tắc tỷ lệ, PENDING không thành MISSED, có check. §3.10 loading: Task 3 skeleton theo bố cục.
- Tên thống nhất: `ReportDay`, `ReportCounts`, `daySummary`, `dayLine`, `doseDetail`, `chartIndex`, `INTAKE_STATUS_LABEL`, `useCountUp`, `ReportLayout.*`, `Segmented.*` dùng cùng tên ở mọi task.
- Khác mockup có chủ đích: kéo đóng sheet chỉ từ phần đầu (Quyết định 9).

## Kết quả thực thi (23/11/2026)

Sáu task đã làm trên nhánh `fix/redesign-UI`, mỗi task một commit. `npx tsc --noEmit`, `npx expo lint` và mọi `npm run check:*` đều pass sau Task 6.

**Khác plan (đã sửa trong code, plan cập nhật theo):**
- Task 1: `check:reports` in ba dòng `PASS`, không phải bốn.
- Task 5: React Native 0.88 không còn `StyleSheet.absoluteFillObject`; `bars` dùng `position: 'absolute'` và bốn cạnh 0. Bỏ thêm `metricSize` / `metricLine` khỏi `ReportLayout` vì không còn ai dùng.
- Task 5: chọn cột ngay khi chạm xuống làm một cú vuốt dọc qua biểu đồ cũng đổi ngày. Giờ chọn khi nhấc tay (chạm) hoặc khi kéo theo chiều ngang; ScrollView giành cử chỉ dọc thì không đổi gì.
- Task 6: ở 360 dp với cỡ chữ hệ thống 1.3, "18/11" xuống dòng và làm lệch dải 7 ngày. Chữ trong cột giờ giữ một dòng và tự thu nhỏ (`numberOfLines={1}`, `adjustsFontSizeToFit`).

**Đã kiểm trên emulator** (Pixel, 1080 × 2400, dữ liệu thật của "Trần Thị A"): segment trượt và chữ đổi màu (quay video), nhảy ngay khi tắt animation; skeleton đúng bố cục; donut chạy 20% → 10% không reset về 0; bấm 7/30 liên tục 11 lần, dừng đúng kỳ cuối; dải 7 ngày, sheet mở, đóng bằng kéo đầu sheet, nền mờ, nút Đóng, Back, kéo ít thì về chỗ; sheet 8 liều cuộn được, không bị thanh điều hướng che; biểu đồ 30 ngày: chạm, kéo ngang, vuốt dọc vẫn cuộn trang, cột 50% cao nửa biểu đồ, "Xem chi tiết" mở đúng ngày; biểu đồ là SeekBar trong cây trợ năng; light, dark; 360 dp với chữ 1.3.

**Chưa kiểm:** đọc bằng TalkBack thật (chỉ đọc cây trợ năng), tài khoản VIEWER, kỳ không có liều nào (không có hồ sơ như vậy để thử mà không đổi dữ liệu người dùng), lỗi tải + "Thử lại" (tắt mạng thì danh sách người thân cũng lỗi trước), iOS. Lần tải đầu đọc 30 ngày mất khoảng 8 giây trên backend dev; chưa so với bản 7 ngày cũ.

