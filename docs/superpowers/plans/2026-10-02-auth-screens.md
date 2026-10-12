# Màn Auth ELCA Connect: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng 3 màn Chào mừng, Đăng nhập, Đăng ký theo spec đã duyệt, kèm cổng auth, lớp dữ liệu mock thay cho API, token Clinic Warmth và font Lexend.

**Architecture:** Root layout dùng `Stack` của Expo Router với hai nhóm `Stack.Protected`: 3 màn auth khi chưa đăng nhập, nhóm `(app)` chứa tab khi đã đăng nhập. Phiên đăng nhập là một React context giữ trong bộ nhớ. Chưa có API: mọi yêu cầu auth đi qua `src/services/auth.ts`, một lớp mock với danh sách tài khoản trong bộ nhớ, có chữ ký hàm giữ nguyên được khi thay bằng API thật. Hai màn form dùng chung khung `AuthForm` và hook `useAuthForm`; hàm kiểm tra dữ liệu và phần lõi của lớp mock là hàm thuần, có script `assert` chạy bằng Node.

**Tech Stack:** Expo SDK 57, Expo Router (typed routes, React Compiler), React Native 0.86, React 19, `react-native-svg`, `@expo-google-fonts/lexend`, `expo-symbols`, `expo-image`.

**Spec:** `docs/superpowers/specs/2026-10-01-auth-screens-design.md`

> **Đổi font (2026-10-02):** Outfit không có chữ tiếng Việt, người dùng đã chọn Lexend. Mọi chỗ trong plan này đã đổi sang Lexend. Task 1 thực tế đã cài Outfit; Task 3B thay nó bằng Lexend.

## Global Constraints

- Package manager là **npm**. Cài thư viện bằng `npx expo install <package>`, không dùng `npm install` trực tiếp.
- Chỉ thêm 2 thư viện: `react-native-svg`, `@expo-google-fonts/lexend`. Không thêm thư viện nào khác.
- React Compiler đang bật: không viết `useMemo` / `useCallback`.
- Màu đọc qua `useTheme()` từ `src/constants/theme.ts`. Ngoại lệ duy nhất được hard-code: màu của nút Google (Google quy định) và màu trắng `#FFFFFF` trên vùng teal.
- Font chỉ dùng Lexend. Chọn độ đậm bằng `fontFamily` (`Fonts.regular` / `Fonts.medium` / `Fonts.bold`), **không** dùng `fontWeight`.
- Màu lỗi là token `error` (`#BA1A1A` / `#FFB4AB`). Không dùng đỏ khẩn cấp `#E63946`.
- Bo góc: input 8, nút 12. Lề ngang màn auth 24 (`Spacing.four`). Input và nút cao 52. Vùng bấm tối thiểu 44.
- Trạng thái đang gửi đổi nhãn nút sang "Đang…", không dùng spinner.
- Không gọi mạng. Màn hình chỉ đăng nhập, đăng ký qua 3 hàm của `src/services/auth.ts`; không màn nào đọc trực tiếp danh sách tài khoản mock.
- Mọi màn phải chạy đúng ở light và dark.
- Toàn bộ chữ trên màn là tiếng Việt, chép đúng từng ký tự từ spec.
- Không sửa tay thư mục `ios/` hoặc `android/`.
- Trước khi báo xong một task: `npx tsc --noEmit` và `npx expo lint` phải sạch.

## Ghi chú chung cho người thực hiện

- **Typed routes:** `app.json` bật `typedRoutes`. Kiểu của route sinh ra trong `.expo/types/` khi dev server chạy. Sau khi thêm hoặc chuyển file route, hãy khởi động `npm run web` trước rồi mới chạy `npx tsc --noEmit`. Nếu không chạy dev server, dùng `npx expo customize tsconfig.json` để sinh lại kiểu.
- **Playwright CLI** chỉ chạy trên bản web. Trình tự chuẩn dùng trong các task:

  ```bash
  npm run web
  ```

  Chạy lệnh trên ở chế độ nền, đợi Expo in URL (thường là `http://localhost:8081`), rồi:

  ```bash
  playwright-cli open http://localhost:8081
  playwright-cli resize 390 844
  playwright-cli snapshot
  playwright-cli screenshot
  ```

  Đổi sang dark:

  ```bash
  playwright-cli run-code "async page => await page.emulateMedia({ colorScheme: 'dark' })"
  ```

  Nếu một lệnh không tồn tại, xem `playwright-cli --help` để lấy tên lệnh tương đương.
- **Cây làm việc hiện có thay đổi chưa commit** của người dùng (logo, `app.json`) và 6 file `assets/images/google-g-*.png` đã cắt sẵn. Task 1 commit chúng.

## Cấu trúc file

| File | Trách nhiệm |
| --- | --- |
| `src/constants/theme.ts` | Token màu light/dark, font, bo góc, khoảng cách |
| `src/components/themed-text.tsx` | Kiểu chữ theo `fontFamily`, thêm `heading` / `body` / `label` / `caption` |
| `src/hooks/use-session.tsx` | `SessionProvider`, `useSession()` |
| `src/app/_layout.tsx` | Nạp font, theme điều hướng, `Stack.Protected` |
| `src/app/(app)/_layout.tsx` | Render `AppTabs` |
| `src/app/(app)/index.tsx`, `explore.tsx` | Màn starter, chỉ chuyển chỗ |
| `src/utils/auth-validation.ts` | Hàm kiểm tra dữ liệu, không phụ thuộc gì |
| `scripts/check-auth-validation.mjs` | Script `assert` cho các hàm trên |
| `src/services/auth.ts` | Lớp mock thay API: tài khoản mẫu, `signIn`, `signUp`, `signInWithGoogle` |
| `scripts/check-auth-mock.mjs` | Script `assert` cho phần lõi của lớp mock |
| `src/components/icon.tsx` | 7 icon qua `expo-symbols` |
| `src/components/auth-header.tsx` | Vùng teal: họa tiết, sóng, logo |
| `src/components/text-field.tsx` | Nhãn, input, icon, nút mắt, lỗi |
| `src/components/button.tsx` | Nút chính |
| `src/components/google-button.tsx` | Nút Google theo quy định thương hiệu |
| `src/components/auth-form.tsx` | Khung chung của hai màn form, dòng chân trang |
| `src/hooks/use-auth-form.ts` | Giá trị, lỗi từng field, lỗi chung, đang gửi, gọi lớp mock |
| `src/app/(auth)/welcome.tsx`, `sign-in.tsx`, `sign-up.tsx` | Ba màn |

---

### Task 1: Token, font Lexend và ESLint

**Files:**
- Modify: `package.json` (qua `npx expo install`)
- Modify: `src/constants/theme.ts` (thay toàn bộ)
- Modify: `src/components/themed-text.tsx` (thay toàn bộ)
- Modify: `src/app/_layout.tsx` (thay toàn bộ)

**Interfaces:**
- Produces:
  - `Colors.light` / `Colors.dark` với các key: `text`, `background`, `backgroundElement`, `backgroundSelected`, `textSecondary`, `surface`, `primary`, `onPrimary`, `outline`, `border`, `error`, `placeholder`, `authHeader`.
  - `Fonts = { regular, medium, bold }`, `Radius = { input: 8, button: 12, card: 16 }`, `Spacing` (giữ nguyên).
  - `ThemedText` nhận thêm `type`: `'heading' | 'body' | 'label' | 'caption'`.

- [ ] **Step 1: Commit các thay đổi sẵn có trong cây làm việc**

```bash
git add app.json assets docs/superpowers
git commit -m "chore: add ELCA brand assets, Google G mark, auth spec and plan"
```

Expected: commit thành công, `git status --short` không còn dòng nào.

- [ ] **Step 2: Cài thư viện**

```bash
npx expo install react-native-svg @expo-google-fonts/lexend
```

Expected: `package.json` có thêm `react-native-svg` và `@expo-google-fonts/lexend` trong `dependencies`.

- [ ] **Step 3: Thay toàn bộ `src/constants/theme.ts`**

```ts
/**
 * Clinic Warmth v2 tokens. Light values come from the Stitch design system;
 * Stitch has no dark theme, so dark values are derived from its inverse-* tokens.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#001B3C',
    background: '#F4FAF9',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E0F2EF',
    textSecondary: '#3D4947',
    surface: '#FFFFFF',
    primary: '#00685D',
    onPrimary: '#FFFFFF',
    outline: '#6D7A77',
    border: 'rgba(42,157,143,0.12)',
    error: '#BA1A1A',
    placeholder: '#6C757D',
    authHeader: '#00685D',
  },
  dark: {
    text: '#ECF1FF',
    background: '#0B213F',
    backgroundElement: '#183153',
    backgroundSelected: '#22406B',
    textSecondary: '#BCC9C6',
    surface: '#183153',
    primary: '#6FD8C8',
    onPrimary: '#00201C',
    outline: '#879391',
    border: 'rgba(111,216,200,0.16)',
    error: '#FFB4AB',
    placeholder: '#879391',
    authHeader: '#005048',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

/** Lexend only. Pick the weight with the family, never with `fontWeight`. */
export const Fonts = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  bold: 'Lexend_700Bold',
} as const;

export const Radius = {
  input: 8,
  button: 12,
  card: 16,
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
```

- [ ] **Step 4: Thay toàn bộ `src/components/themed-text.tsx`**

```tsx
import { StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?:
    | 'default'
    | 'title'
    | 'small'
    | 'smallBold'
    | 'subtitle'
    | 'link'
    | 'linkPrimary'
    | 'code'
    | 'heading'
    | 'body'
    | 'label'
    | 'caption';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const color = theme[themeColor ?? (type === 'linkPrimary' ? 'primary' : 'text')];

  return <Text style={[{ color }, styles[type], style]} {...rest} />;
}

const styles = StyleSheet.create({
  small: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  smallBold: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    lineHeight: 20,
  },
  default: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 48,
    lineHeight: 52,
  },
  subtitle: {
    fontFamily: Fonts.bold,
    fontSize: 32,
    lineHeight: 44,
  },
  link: {
    fontFamily: Fonts.regular,
    lineHeight: 30,
    fontSize: 14,
  },
  linkPrimary: {
    fontFamily: Fonts.regular,
    lineHeight: 30,
    fontSize: 14,
  },
  code: {
    fontFamily: Fonts.medium,
    fontSize: 12,
  },
  heading: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    lineHeight: 34,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 16,
    lineHeight: 26,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 16,
    lineHeight: 22,
  },
  caption: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    lineHeight: 20,
  },
});
```

- [ ] **Step 5: Thay toàn bộ `src/app/_layout.tsx`**

Bản này mới nạp font và đặt theme điều hướng. Cổng auth thêm ở Task 2.

```tsx
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { Colors } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });

  // The native splash stays up until AnimatedSplashOverlay mounts and hides it.
  if (!fontsLoaded && !fontError) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.primary,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}
```

- [ ] **Step 6: Thiết lập ESLint và chạy kiểm tra**

Repo chưa có cấu hình ESLint. Lần chạy đầu của `expo lint` sẽ cài `eslint` và `eslint-config-expo` rồi tạo `eslint.config.js`. Nếu được hỏi có cài không thì đồng ý.

```bash
npx expo lint
```

```bash
npx tsc --noEmit
```

Expected: cả hai lệnh kết thúc không có lỗi. Nếu `expo lint` báo lỗi ở các file starter không thuộc task này, ghi lại và báo người dùng, không tự sửa.

- [ ] **Step 7: Kiểm tra bằng mắt trên web**

Khởi động `npm run web` ở chế độ nền, rồi:

```bash
playwright-cli open http://localhost:8081
playwright-cli resize 390 844
playwright-cli screenshot
```

Expected: màn starter "Welcome to Expo" hiện trên nền mint `#F4FAF9`, chữ màu navy, font là Lexend (chữ "a" và "g" tròn một tầng). Đổi sang dark bằng lệnh `run-code` ở phần ghi chú chung và chụp lại: nền `#0B213F`, chữ sáng.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json eslint.config.js src/constants/theme.ts src/components/themed-text.tsx src/app/_layout.tsx
git commit -m "feat: port Clinic Warmth tokens and load Lexend"
```

---

### Task 2: Phiên đăng nhập và cổng route

Task này dựng khung điều hướng bằng 3 màn tạm. Tài liệu Expo không nói rõ `NativeTabs` lồng trong `Stack.Protected` có chạy đúng không, nên phải kiểm tra sớm, trước khi dựng UI thật. Ba màn tạm bị thay hoàn toàn ở Task 4, 5, 6.

**Files:**
- Create: `src/hooks/use-session.tsx`
- Create: `src/app/(app)/_layout.tsx`
- Move: `src/app/index.tsx` → `src/app/(app)/index.tsx`
- Move: `src/app/explore.tsx` → `src/app/(app)/explore.tsx`
- Create: `src/app/(auth)/welcome.tsx`, `src/app/(auth)/sign-in.tsx`, `src/app/(auth)/sign-up.tsx` (bản tạm)
- Modify: `src/app/_layout.tsx` (thay toàn bộ)

**Interfaces:**
- Consumes: `Colors`, `ThemedText` type `heading` từ Task 1.
- Produces:
  - `SessionProvider({ children })`
  - `useSession(): { signedIn: boolean; signIn: () => void; signOut: () => void }`
  - Route: `/welcome`, `/sign-in`, `/sign-up` (chưa đăng nhập); `/`, `/explore` (đã đăng nhập).

- [ ] **Step 1: Tạo `src/hooks/use-session.tsx`**

```tsx
import { createContext, use, useState, type PropsWithChildren } from 'react';

type Session = {
  signedIn: boolean;
  signIn: () => void;
  signOut: () => void;
};

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: PropsWithChildren) {
  // ponytail: in-memory session, lost on reload. Persist it (expo-secure-store) when the real auth API lands.
  const [signedIn, setSignedIn] = useState(false);

  return (
    <SessionContext
      value={{
        signedIn,
        signIn: () => setSignedIn(true),
        signOut: () => setSignedIn(false),
      }}>
      {children}
    </SessionContext>
  );
}

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession must be used inside SessionProvider');
  return session;
}
```

- [ ] **Step 2: Chuyển hai màn starter vào nhóm `(app)`**

```bash
mkdir -p "src/app/(app)" "src/app/(auth)"
git mv src/app/index.tsx "src/app/(app)/index.tsx"
git mv src/app/explore.tsx "src/app/(app)/explore.tsx"
```

Hai file này chỉ import bằng alias `@/`, nên không cần sửa nội dung.

- [ ] **Step 3: Tạo `src/app/(app)/_layout.tsx`**

```tsx
import AppTabs from '@/components/app-tabs';

export default function AppLayout() {
  return <AppTabs />;
}
```

- [ ] **Step 4: Tạo 3 màn auth tạm**

`src/app/(auth)/welcome.tsx`:

```tsx
import { Link } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function WelcomeScreen() {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Chào mừng</ThemedText>
      <Link href="/sign-in">
        <ThemedText type="linkPrimary">Bắt đầu</ThemedText>
      </Link>
    </ThemedView>
  );
}
```

`src/app/(auth)/sign-in.tsx`:

```tsx
import { Link } from 'expo-router';
import { Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useSession } from '@/hooks/use-session';

export default function SignInScreen() {
  const { signIn } = useSession();

  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Đăng nhập</ThemedText>
      <Pressable accessibilityRole="button" onPress={signIn}>
        <ThemedText type="linkPrimary">Vào app</ThemedText>
      </Pressable>
      <Link href="/sign-up" replace>
        <ThemedText type="linkPrimary">Đăng ký</ThemedText>
      </Link>
    </ThemedView>
  );
}
```

`src/app/(auth)/sign-up.tsx`:

```tsx
import { Link } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function SignUpScreen() {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Đăng ký</ThemedText>
      <Link href="/sign-in" replace>
        <ThemedText type="linkPrimary">Đăng nhập</ThemedText>
      </Link>
    </ThemedView>
  );
}
```

- [ ] **Step 5: Thay toàn bộ `src/app/_layout.tsx`**

```tsx
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Colors } from '@/constants/theme';
import { SessionProvider, useSession } from '@/hooks/use-session';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { signedIn } = useSession();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="(auth)/welcome" />
        <Stack.Screen name="(auth)/sign-in" />
        <Stack.Screen name="(auth)/sign-up" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });

  // The native splash stays up until AnimatedSplashOverlay mounts and hides it.
  if (!fontsLoaded && !fontError) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.primary,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <SessionProvider>
        <AnimatedSplashOverlay />
        <RootNavigator />
      </SessionProvider>
    </ThemeProvider>
  );
}
```

- [ ] **Step 6: Kiểm tra cổng auth trên web**

Khởi động lại `npm run web` (để sinh lại typed routes), rồi:

```bash
playwright-cli open http://localhost:8081
playwright-cli resize 390 844
playwright-cli snapshot
```

Expected, theo thứ tự:

1. Snapshot đầu có chữ "Chào mừng" và link "Bắt đầu". Không có chữ "Welcome to Expo".
2. `playwright-cli click <ref của "Bắt đầu">` → snapshot có "Đăng nhập", "Vào app", "Đăng ký".
3. Click "Đăng ký" → snapshot có tiêu đề "Đăng ký". Click "Đăng nhập" → quay lại màn Đăng nhập.
4. Click "Vào app" → snapshot có "Welcome to Expo" và thanh tab "Home", "Explore". Không còn chữ "Đăng nhập".

**Nếu bước 1 mở ra màn khác `welcome`** (ví dụ `sign-in`): thêm dòng sau vào `src/app/_layout.tsx`, ngay dưới `SplashScreen.preventAutoHideAsync();`, rồi kiểm tra lại:

```tsx
export const unstable_settings = { anchor: '(auth)/welcome' };
```

- [ ] **Step 7: Kiểm tra `NativeTabs` trên native**

Bản web dùng `app-tabs.web.tsx` (tab JS), nên không kiểm tra được `NativeTabs`. Chạy trên trình giả lập hoặc máy thật:

```bash
npm run android
```

Expected: mở app thấy "Chào mừng"; bấm "Bắt đầu" rồi "Vào app" thấy màn starter với thanh tab hệ thống "Home", "Explore"; chuyển tab hoạt động.

**Nếu thanh tab không hiện hoặc app lỗi khi vào nhóm `(app)`:** thay nội dung `src/app/(app)/_layout.tsx` bằng tab JS của Expo Router, là cách lồng tab trong Stack có trong tài liệu:

```tsx
import { Tabs } from 'expo-router';

export default function AppLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
    </Tabs>
  );
}
```

Nếu không có trình giả lập hoặc máy thật: ghi rõ trong báo cáo là bước này **chưa được kiểm tra**, không ghi là đã qua.

- [ ] **Step 8: Typecheck, lint, commit**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

```bash
git add src/app src/hooks/use-session.tsx
git commit -m "feat: gate app tabs behind an in-memory auth session"
```

---

### Task 3: Hàm kiểm tra dữ liệu và lớp mock auth (TDD)

**Files:**
- Create: `scripts/check-auth-validation.mjs`
- Create: `src/utils/auth-validation.ts`
- Create: `scripts/check-auth-mock.mjs`
- Create: `src/services/auth.ts`

**Interfaces:**
- Produces, từ `src/utils/auth-validation.ts`:
  - `type FieldErrors<K extends string> = Partial<Record<K, string>>`
  - `type SignInValues = { identifier: string; password: string }`
  - `type SignUpValues = { name: string; email: string; phone: string; password: string }`
  - `validateSignIn(values: SignInValues): FieldErrors<keyof SignInValues>`
  - `validateSignUp(values: SignUpValues): FieldErrors<keyof SignUpValues>`
- Produces, từ `src/services/auth.ts`:
  - `type AuthResult = { ok: true } | { ok: false; field?: 'email' | 'phone'; message: string }`
  - `signIn(identifier: string, password: string): Promise<AuthResult>`
  - `signUp(values: SignUpValues): Promise<AuthResult>`
  - `signInWithGoogle(): Promise<AuthResult>`
  - `type MockAccount`, `matchAccount(list, identifier, password): AuthResult`, `registerAccount(list, values): AuthResult` (chỉ để script kiểm tra dùng, màn hình không gọi).

Hai file `.ts` này chỉ dùng cú pháp TypeScript xóa được (không `enum`, không `namespace`) và không import giá trị nào lúc chạy, để Node 24 import trực tiếp. `import type` thì được, vì Node xóa nó đi trước khi chạy.

- [ ] **Step 1: Viết script kiểm tra (sẽ fail)**

`scripts/check-auth-validation.mjs`:

```js
import assert from 'node:assert/strict';

import { validateSignIn, validateSignUp } from '../src/utils/auth-validation.ts';

// Sign in
assert.deepEqual(validateSignIn({ identifier: '', password: '' }), {
  identifier: 'Nhập email hoặc số điện thoại',
  password: 'Nhập mật khẩu',
});
assert.deepEqual(validateSignIn({ identifier: '   ', password: 'x' }), {
  identifier: 'Nhập email hoặc số điện thoại',
});
assert.deepEqual(validateSignIn({ identifier: 'abc', password: 'x' }), {
  identifier: 'Email hoặc số điện thoại chưa đúng',
});
assert.deepEqual(validateSignIn({ identifier: '090123456', password: 'x' }), {
  identifier: 'Email hoặc số điện thoại chưa đúng',
});
assert.deepEqual(validateSignIn({ identifier: 'ten@email.com', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: ' ten@email.com ', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: '0901 234 567', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: '0901234567', password: 'x' }), {});

// Sign up
assert.deepEqual(validateSignUp({ name: '', email: '', phone: '', password: '' }), {
  name: 'Nhập họ và tên',
  email: 'Email chưa đúng định dạng',
  phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0',
  password: 'Mật khẩu cần ít nhất 8 ký tự',
});
assert.deepEqual(
  validateSignUp({ name: ' A ', email: 'a@b', phone: '1901234567', password: '1234567' }),
  {
    name: 'Nhập họ và tên',
    email: 'Email chưa đúng định dạng',
    phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0',
    password: 'Mật khẩu cần ít nhất 8 ký tự',
  },
);
assert.deepEqual(
  validateSignUp({ name: 'An', email: 'a@b.c', phone: '09012345678', password: '12345678' }),
  { phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' },
);
assert.deepEqual(
  validateSignUp({
    name: 'Nguyễn Văn A',
    email: 'ten@email.com',
    phone: '0901 234 567',
    password: '12345678',
  }),
  {},
);

console.log('auth-validation: ok');
```

- [ ] **Step 2: Chạy để thấy fail**

```bash
node scripts/check-auth-validation.mjs
```

Expected: FAIL với `ERR_MODULE_NOT_FOUND` cho `src/utils/auth-validation.ts`.

- [ ] **Step 3: Viết `src/utils/auth-validation.ts`**

```ts
export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type SignInValues = { identifier: string; password: string };
export type SignUpValues = { name: string; email: string; phone: string; password: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^0\d{9}$/;

const isEmail = (value: string) => EMAIL.test(value.trim());
const isPhone = (value: string) => PHONE.test(value.replace(/\s/g, ''));

export function validateSignIn({ identifier, password }: SignInValues) {
  const errors: FieldErrors<keyof SignInValues> = {};

  if (!identifier.trim()) errors.identifier = 'Nhập email hoặc số điện thoại';
  else if (!isEmail(identifier) && !isPhone(identifier))
    errors.identifier = 'Email hoặc số điện thoại chưa đúng';
  if (!password) errors.password = 'Nhập mật khẩu';

  return errors;
}

export function validateSignUp({ name, email, phone, password }: SignUpValues) {
  const errors: FieldErrors<keyof SignUpValues> = {};

  if (name.trim().length < 2) errors.name = 'Nhập họ và tên';
  if (!isEmail(email)) errors.email = 'Email chưa đúng định dạng';
  if (!isPhone(phone)) errors.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0';
  if (password.length < 8) errors.password = 'Mật khẩu cần ít nhất 8 ký tự';

  return errors;
}
```

- [ ] **Step 4: Chạy lại để thấy pass**

```bash
node scripts/check-auth-validation.mjs
```

Expected: in ra `auth-validation: ok`, mã thoát 0.

- [ ] **Step 5: Viết script kiểm tra lớp mock (sẽ fail)**

`scripts/check-auth-mock.mjs`:

```js
import assert from 'node:assert/strict';

import { matchAccount, registerAccount } from '../src/services/auth.ts';

const wrong = { ok: false, message: 'Email, số điện thoại hoặc mật khẩu chưa đúng' };
const list = () => [
  { name: 'Nguyễn Văn A', email: 'demo@elca.vn', phone: '0901234567', password: 'elca1234' },
];

// Sign in: by email (any case, surrounding spaces) or by phone (with or without spaces).
assert.deepEqual(matchAccount(list(), 'demo@elca.vn', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), ' Demo@ELCA.vn ', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), '0901234567', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), '0901 234 567', 'elca1234'), { ok: true });

// Wrong password and unknown account give the same message.
assert.deepEqual(matchAccount(list(), 'demo@elca.vn', 'sai-mat-khau'), wrong);
assert.deepEqual(matchAccount(list(), 'khac@elca.vn', 'elca1234'), wrong);

// Sign up: duplicates are rejected on the matching field and nothing is added.
const accounts = list();
assert.deepEqual(
  registerAccount(accounts, {
    name: 'B',
    email: 'DEMO@elca.vn',
    phone: '0912345678',
    password: '12345678',
  }),
  { ok: false, field: 'email', message: 'Email này đã có tài khoản' },
);
assert.deepEqual(
  registerAccount(accounts, {
    name: 'B',
    email: 'b@elca.vn',
    phone: '0901 234 567',
    password: '12345678',
  }),
  { ok: false, field: 'phone', message: 'Số điện thoại này đã có tài khoản' },
);
assert.equal(accounts.length, 1);

// A new account is stored normalised and can sign in afterwards.
assert.deepEqual(
  registerAccount(accounts, {
    name: ' Trần Thị B ',
    email: ' B@elca.vn ',
    phone: '0912 345 678',
    password: '12345678',
  }),
  { ok: true },
);
assert.deepEqual(accounts[1], {
  name: 'Trần Thị B',
  email: 'b@elca.vn',
  phone: '0912345678',
  password: '12345678',
});
assert.deepEqual(matchAccount(accounts, '0912345678', '12345678'), { ok: true });

console.log('auth-mock: ok');
```

- [ ] **Step 6: Chạy để thấy fail**

```bash
node scripts/check-auth-mock.mjs
```

Expected: FAIL với `ERR_MODULE_NOT_FOUND` cho `src/services/auth.ts`.

- [ ] **Step 7: Viết `src/services/auth.ts`**

```ts
import type { SignUpValues } from '@/utils/auth-validation';

// ponytail: mock data standing in for the auth API, which does not exist yet.
// When it does, replace the bodies of signIn / signUp / signInWithGoogle with real
// requests and delete everything above them. Keep their signatures: screens depend
// only on those three functions.

export type AuthResult =
  | { ok: true }
  | { ok: false; field?: 'email' | 'phone'; message: string };

export type MockAccount = { name: string; email: string; phone: string; password: string };

// Demo account for trying the flow. Fake data, not a real credential.
const accounts: MockAccount[] = [
  { name: 'Nguyễn Văn A', email: 'demo@elca.vn', phone: '0901234567', password: 'elca1234' },
];

const RESPONSE_DELAY_MS = 800;

const normalizeEmail = (value: string) => value.trim().toLowerCase();
const normalizePhone = (value: string) => value.replace(/\s/g, '');

export function matchAccount(
  list: MockAccount[],
  identifier: string,
  password: string,
): AuthResult {
  const account = list.find(
    (item) =>
      item.email === normalizeEmail(identifier) || item.phone === normalizePhone(identifier),
  );

  // One message for both cases, so the form does not reveal which accounts exist.
  if (!account || account.password !== password)
    return { ok: false, message: 'Email, số điện thoại hoặc mật khẩu chưa đúng' };

  return { ok: true };
}

export function registerAccount(list: MockAccount[], values: SignUpValues): AuthResult {
  const email = normalizeEmail(values.email);
  const phone = normalizePhone(values.phone);

  if (list.some((item) => item.email === email))
    return { ok: false, field: 'email', message: 'Email này đã có tài khoản' };
  if (list.some((item) => item.phone === phone))
    return { ok: false, field: 'phone', message: 'Số điện thoại này đã có tài khoản' };

  list.push({ name: values.name.trim(), email, phone, password: values.password });
  return { ok: true };
}

function respond(result: AuthResult) {
  return new Promise<AuthResult>((resolve) => setTimeout(() => resolve(result), RESPONSE_DELAY_MS));
}

export function signIn(identifier: string, password: string) {
  return respond(matchAccount(accounts, identifier, password));
}

export function signUp(values: SignUpValues) {
  return respond(registerAccount(accounts, values));
}

export function signInWithGoogle() {
  return respond({ ok: true });
}
```

- [ ] **Step 8: Chạy lại để thấy pass**

```bash
node scripts/check-auth-mock.mjs
```

Expected: in ra `auth-mock: ok`, mã thoát 0.

- [ ] **Step 9: Typecheck, lint, commit**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

```bash
git add scripts/check-auth-validation.mjs scripts/check-auth-mock.mjs src/utils/auth-validation.ts src/services/auth.ts
git commit -m "feat: add auth validation and mock auth service with runnable checks"
```

---

### Task 3B: Đổi font từ Outfit sang Lexend

Thêm vào ngày 2026-10-02, sau khi Task 1 đến Task 3 đã xong. Font Outfit trên Google Fonts chỉ có bộ chữ Latin và Latin mở rộng: thiếu `ơ`, `ư` và gần như toàn bộ chữ có dấu hỏi, ngã, nặng và dấu kép (`ừ`, `ắ`, `ầ`, `ệ`…). Những chữ đó hiện bằng font dự phòng khác hẳn. Người dùng đã chọn Lexend thay thế.

**Files:**
- Modify: `package.json`, `package-lock.json` (qua lệnh cài và gỡ gói)
- Modify: `src/constants/theme.ts` (khối `Fonts` và chú thích phía trên)
- Modify: `src/app/_layout.tsx` (import font và lời gọi `useFonts`)

**Interfaces:**
- Consumes: `Fonts` và root layout từ Task 1.
- Produces: `Fonts = { regular: 'Lexend_400Regular', medium: 'Lexend_500Medium', bold: 'Lexend_700Bold' }`. Tên key (`regular`, `medium`, `bold`) không đổi, nên mọi nơi dùng `Fonts.*` không phải sửa.

- [ ] **Step 1: Cài Lexend, gỡ Outfit**

```bash
npx expo install @expo-google-fonts/lexend
```

```bash
npm uninstall @expo-google-fonts/outfit
```

Expected: `package.json` có `@expo-google-fonts/lexend`, không còn `@expo-google-fonts/outfit`.

- [ ] **Step 2: Xác nhận Lexend có đủ chữ tiếng Việt**

```bash
node .superpowers/sdd/2026-10-02-auth-screens/check-font-coverage.mjs node_modules/@expo-google-fonts/lexend/400Regular/Lexend_400Regular.ttf node_modules/@expo-google-fonts/lexend/500Medium/Lexend_500Medium.ttf node_modules/@expo-google-fonts/lexend/700Bold/Lexend_700Bold.ttf
```

Expected: 3 dòng, mỗi dòng kết thúc bằng `all Vietnamese letters present`, mã thoát 0. Nếu có dòng `MISSING …` thì dừng lại và báo BLOCKED, không sửa tiếp.

- [ ] **Step 3: Sửa khối `Fonts` trong `src/constants/theme.ts`**

Thay khối này:

```ts
/** Outfit only. Pick the weight with the family, never with `fontWeight`. */
export const Fonts = {
  regular: 'Outfit_400Regular',
  medium: 'Outfit_500Medium',
  bold: 'Outfit_700Bold',
} as const;
```

bằng:

```ts
/**
 * Lexend only. The Stitch design system names Outfit, but Outfit has no Vietnamese glyphs.
 * Pick the weight with the family, never with `fontWeight`.
 */
export const Fonts = {
  regular: 'Lexend_400Regular',
  medium: 'Lexend_500Medium',
  bold: 'Lexend_700Bold',
} as const;
```

- [ ] **Step 4: Sửa import và `useFonts` trong `src/app/_layout.tsx`**

Thay khối import font:

```tsx
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_700Bold,
  useFonts,
} from '@expo-google-fonts/outfit';
```

bằng:

```tsx
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
```

Và thay dòng:

```tsx
  const [fontsLoaded, fontError] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_700Bold });
```

bằng:

```tsx
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });
```

Không sửa gì khác trong hai file.

- [ ] **Step 5: Xác nhận không còn tham chiếu Outfit trong mã nguồn**

Tìm chuỗi `Outfit` (không phân biệt hoa thường) trong `src/` và `package.json`.

Expected: không có kết quả nào.

- [ ] **Step 6: Typecheck, lint và kiểm tra trên web**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

Khởi động `npm run web` ở chế độ nền, rồi:

```bash
playwright-cli open http://localhost:8081
playwright-cli resize 390 844
playwright-cli run-code "async page => { await page.evaluate(() => document.fonts.ready); return await page.evaluate(() => ({ heading: getComputedStyle([...document.querySelectorAll('div')].find(el => el.textContent === 'Chào mừng')).fontFamily, covers: document.fonts.check('700 28px Lexend_700Bold', 'ừắầơưệ') })) }"
playwright-cli screenshot
```

Expected: `heading` chứa `Lexend_700Bold`; `covers` là `true`. Trong ảnh chụp màn Chào mừng tạm, chữ "ừ" trong "mừng" và chữ "ắ", "ầ" trong "Bắt đầu" cùng một kiểu chữ với các chữ còn lại, không có chữ nào có chân. Lưu ảnh với tên `task3b-welcome.png`.

Nếu lệnh `run-code` không tìm thấy phần tử (cấu trúc DOM khác), kiểm tra bằng cách tương đương và ghi lại cách đã dùng.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json src/constants/theme.ts src/app/_layout.tsx
git commit -m "feat: switch typeface from Outfit to Lexend for Vietnamese coverage"
```

---

### Task 4: Màn Chào mừng

**Files:**
- Create: `src/components/icon.tsx`
- Create: `src/components/auth-header.tsx`
- Modify: `src/app/(auth)/welcome.tsx` (thay toàn bộ bản tạm)

**Interfaces:**
- Consumes: `Colors` key `authHeader`, `background`, `primary`, `onPrimary`; `Fonts`; `Spacing`; `ThemedText` type `heading`, `body`, `label`.
- Produces:
  - `type IconName = 'person' | 'lock' | 'mail' | 'call' | 'visibility' | 'visibility-off' | 'arrow-forward'`
  - `Icon({ name: IconName; size?: number; color: ColorValue })`, `size` mặc định 20.
  - `AuthHeader({ height?: number; showBrand?: boolean })`. Không truyền `height` thì header chiếm phần còn lại (`flex: 1`).

- [ ] **Step 1: Tạo `src/components/icon.tsx`**

```tsx
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

// SF Symbols on iOS, Material Symbols (the set Stitch uses) on Android and web.
const symbols = {
  person: { ios: 'person', android: 'person', web: 'person' },
  lock: { ios: 'lock', android: 'lock', web: 'lock' },
  mail: { ios: 'envelope', android: 'mail', web: 'mail' },
  call: { ios: 'phone', android: 'call', web: 'call' },
  visibility: { ios: 'eye', android: 'visibility', web: 'visibility' },
  'visibility-off': { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' },
  'arrow-forward': { ios: 'arrow.right', android: 'arrow_forward', web: 'arrow_forward' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof symbols;

type IconProps = {
  name: IconName;
  size?: number;
  color: ColorValue;
};

export function Icon({ name, size = 20, color }: IconProps) {
  return <SymbolView name={symbols[name]} size={size} tintColor={color} />;
}
```

- [ ] **Step 2: Tạo `src/components/auth-header.tsx`**

```tsx
import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { G, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ON_HEADER = '#FFFFFF';
const WAVE_HEIGHT = 120;

// Both shapes are drawn on a 24x24 grid.
const CROSS = 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z';
const HEART =
  'M12 20.5C5.5 15.5 3 12.3 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8c0 3.5-2.5 6.7-9 11.7z';
const WAVE = 'M0 33 C72 4 144 19 202 66 C264 113 336 109 390 77 V120 H0 Z';

type PatternItem = {
  d: string;
  /** Left edge as a fraction of the header width. */
  x: number;
  /** Top edge in points from the top of the header. */
  y: number;
  size: number;
  rotate: number;
  /** Sits where the logo goes; hidden when the logo is shown. */
  brandZone?: boolean;
};

// One list for every header height: shorter headers simply clip the lower items.
const PATTERN: PatternItem[] = [
  { d: CROSS, x: 0.06, y: 40, size: 60, rotate: -12, brandZone: true },
  { d: HEART, x: 0.43, y: 40, size: 40, rotate: 10, brandZone: true },
  { d: CROSS, x: 0.72, y: 46, size: 80, rotate: 18 },
  { d: HEART, x: 0.58, y: 100, size: 30, rotate: -8 },
  { d: CROSS, x: 0.27, y: 137, size: 43, rotate: -20 },
  { d: HEART, x: 0.52, y: 152, size: 65, rotate: -8 },
  { d: CROSS, x: 0.85, y: 188, size: 36, rotate: -10 },
  { d: CROSS, x: 0.04, y: 224, size: 72, rotate: 14 },
  { d: HEART, x: 0.34, y: 253, size: 40, rotate: 12 },
  { d: CROSS, x: 0.63, y: 275, size: 54, rotate: 20 },
  { d: CROSS, x: 0.14, y: 336, size: 32, rotate: 0 },
  { d: HEART, x: 0.82, y: 336, size: 54, rotate: -16 },
  { d: CROSS, x: 0.46, y: 384, size: 44, rotate: -14 },
  { d: CROSS, x: 0.76, y: 436, size: 60, rotate: 12 },
];

type AuthHeaderProps = {
  /** Omit to let the header fill the remaining space. */
  height?: number;
  showBrand?: boolean;
};

export function AuthHeader({ height, showBrand = false }: AuthHeaderProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const { top } = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.header,
        { backgroundColor: theme.authHeader },
        height === undefined ? styles.fill : { height },
      ]}>
      <View aria-hidden style={styles.decoration}>
        <Svg width="100%" height="100%">
          {PATTERN.filter((item) => !(showBrand && item.brandZone)).map((item, index) => {
            const scale = item.size / 24;
            const half = item.size / 2;
            return (
              <G
                key={index}
                transform={`translate(${item.x * width} ${item.y}) rotate(${item.rotate} ${half} ${half}) scale(${scale})`}>
                <Path
                  d={item.d}
                  fill="none"
                  stroke={ON_HEADER}
                  strokeOpacity={0.22}
                  strokeWidth={2 / scale}
                  strokeLinejoin="round"
                />
              </G>
            );
          })}
        </Svg>
        <Svg
          style={styles.wave}
          width="100%"
          height={WAVE_HEIGHT}
          viewBox="0 0 390 120"
          preserveAspectRatio="none">
          <Path d={WAVE} fill={theme.background} />
        </Svg>
      </View>

      {showBrand ? (
        <View accessible accessibilityLabel="ELCA Connect" style={[styles.brand, { top: top + 12 }]}>
          <Image
            source={require('@/assets/images/splash-icon.png')}
            tintColor={ON_HEADER}
            contentFit="contain"
            style={styles.mark}
          />
          <ThemedText style={styles.wordmark}>ELCA Connect</ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
    minHeight: 240,
  },
  decoration: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  wave: {
    position: 'absolute',
    left: 0,
    // 1pt overlap hides the hairline between the wave and the content below.
    bottom: -1,
  },
  brand: {
    position: 'absolute',
    left: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  mark: {
    width: 28,
    height: 28,
  },
  wordmark: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: ON_HEADER,
  },
});
```

- [ ] **Step 3: Thay toàn bộ `src/app/(auth)/welcome.tsx`**

```tsx
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth-header';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { bottom } = useSafeAreaInsets();

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      <AuthHeader />

      <View style={[styles.content, { paddingBottom: bottom + Spacing.three }]}>
        <View accessible accessibilityLabel="ELCA Connect" style={styles.logo}>
          {/* The navy part of the colour mark disappears on the dark background, so tint it there. */}
          <Image
            source={require('@/assets/images/splash-icon.png')}
            tintColor={dark ? theme.primary : null}
            contentFit="contain"
            style={styles.mark}
          />
          <ThemedText style={styles.wordmark}>
            ELCA <ThemedText style={[styles.wordmark, { color: theme.primary }]}>Connect</ThemedText>
          </ThemedText>
        </View>

        <ThemedText type="heading" accessibilityRole="header">
          Kết nối chăm sóc, gắn kết yêu thương
        </ThemedText>
        <ThemedText type="body" themeColor="textSecondary">
          Theo dõi sức khỏe, thuốc và cảnh báo của người thân ở một nơi.
        </ThemedText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bắt đầu"
          onPress={() => router.push('/sign-in')}
          style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
          <ThemedText type="label">Bắt đầu</ThemedText>
          <View style={[styles.circle, { backgroundColor: theme.primary }]}>
            <Icon name="arrow-forward" size={24} color={theme.onPrimary} />
          </View>
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: 12,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  mark: {
    width: 40,
    height: 40,
  },
  wordmark: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 12,
    // 20 + the 12 gap above = the 32 the spec asks for.
    marginTop: 20,
    minHeight: 56,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
});
```

- [ ] **Step 4: Typecheck và lint**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

- [ ] **Step 5: Kiểm tra bằng mắt, light và dark**

```bash
playwright-cli open http://localhost:8081
playwright-cli resize 390 844
playwright-cli screenshot
```

Expected ở light:

- Vùng teal `#00685D` chiếm phần trên, có chữ thập và trái tim nét trắng mờ, nét dày đều nhau dù kích thước khác nhau.
- Đường sóng ở đáy vùng teal: bên trái cao, lõm xuống ở khoảng 2/3 chiều ngang, nhích lên ở mép phải. Không có vạch kẻ giữa sóng và nền mint.
- Dưới sóng: biểu tượng ELCA màu, chữ "ELCA" navy và "Connect" teal, tiêu đề "Kết nối chăm sóc, gắn kết yêu thương", dòng mô tả, hàng "Bắt đầu" với nút tròn teal có mũi tên trắng ở góc phải.
- Không phần tử nào đè lên nhau.

Đổi sang dark (lệnh `run-code` ở ghi chú chung), chụp lại. Expected: vùng trên `#005048`, nền dưới `#0B213F`, biểu tượng logo một màu `#6FD8C8`, chữ sáng, nút tròn `#6FD8C8` với mũi tên tối.

Bấm "Bắt đầu": `playwright-cli snapshot` phải có tiêu đề "Đăng nhập" (màn tạm của Task 2).

So với mockup đã duyệt, nếu họa tiết quá dày hoặc quá thưa thì chỉnh `x`, `y`, `size` trong `PATTERN`, giữ tỉ lệ khoảng 2 chữ thập : 1 trái tim.

- [ ] **Step 6: Commit**

```bash
git add src/components/icon.tsx src/components/auth-header.tsx "src/app/(auth)/welcome.tsx"
git commit -m "feat: add welcome screen with wave header"
```

---

### Task 5: Màn Đăng nhập

**Files:**
- Create: `src/components/text-field.tsx`
- Create: `src/components/button.tsx`
- Create: `src/components/google-button.tsx`
- Create: `src/hooks/use-auth-form.ts`
- Create: `src/components/auth-form.tsx`
- Modify: `src/app/(auth)/sign-in.tsx` (thay toàn bộ bản tạm)

**Interfaces:**
- Consumes: `Icon`, `IconName`, `AuthHeader` (Task 4); `useSession` (Task 2); `FieldErrors`, `SignInValues`, `validateSignIn`, `AuthResult`, `signIn`, `signInWithGoogle` của `src/services/auth.ts` (Task 3); `Colors`, `Fonts`, `Radius`, `Spacing` (Task 1).
- Produces:
  - `TextField(props: TextInputProps & { label: string; icon: IconName; error?: string; helper?: string; secure?: boolean; ref?: Ref<TextInput> })`
  - `Button({ label: string; onPress: () => void; loading?: boolean })`
  - `GoogleButton({ onPress: () => void; disabled?: boolean })`
  - `useAuthForm<V>(initial: V, validate: (values: V) => FieldErrors<keyof V & string>, request: (values: V) => Promise<AuthResult>)` trả về `{ values: V; errors: FieldErrors<keyof V & string>; formError: string | undefined; submitting: boolean; change(key, value): void; submit(): (keyof V & string) | undefined; send(request: () => Promise<AuthResult>): Promise<void> }`. `submit()` trả về field lỗi đầu tiên, hoặc `undefined` nếu đã gửi. `send()` gửi một yêu cầu bất kỳ mà không kiểm tra form (dùng cho nút Google).
  - `AuthForm({ headerHeight: number; title: string; error?: string; actions: ReactNode; children: ReactNode })`
  - `AuthFooterLink({ prompt: string; label: string; onPress: () => void })`

- [ ] **Step 1: Tạo `src/components/text-field.tsx`**

```tsx
import { useState, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type TextFieldProps = TextInputProps & {
  label: string;
  icon: IconName;
  error?: string;
  helper?: string;
  /** Password field: hides the text and adds a show/hide toggle. */
  secure?: boolean;
  ref?: Ref<TextInput>;
};

// Inner padding shrinks as the border grows so the content does not shift on focus.
const INSET = 15;

export function TextField({
  label,
  icon,
  error,
  helper,
  secure = false,
  ref,
  style,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const borderColor = error ? theme.error : focused ? theme.primary : theme.outline;
  const borderWidth = error || focused ? 2 : 1;
  const message = error || helper;

  return (
    <View style={styles.field}>
      <ThemedText type="label">{label}</ThemedText>

      <View
        style={[
          styles.box,
          {
            backgroundColor: theme.surface,
            borderColor,
            borderWidth,
            paddingLeft: INSET - borderWidth,
            paddingRight: secure ? 0 : INSET - borderWidth,
          },
        ]}>
        <Icon name={icon} color={theme.textSecondary} />
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          placeholderTextColor={theme.placeholder}
          secureTextEntry={hidden}
          style={[styles.input, { color: theme.text }, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          {...rest}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
            onPress={() => setHidden(!hidden)}
            style={styles.toggle}>
            <Icon name={hidden ? 'visibility' : 'visibility-off'} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {message ? (
        <ThemedText
          type="caption"
          themeColor={error ? 'error' : 'textSecondary'}
          role={error ? 'alert' : undefined}
          accessibilityLiveRegion={error ? 'polite' : 'none'}
          style={styles.message}>
          {message}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: 6,
  },
  box: {
    height: 52,
    borderRadius: Radius.input,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingVertical: 0,
    fontFamily: Fonts.regular,
    fontSize: 16,
    // The box border already shows focus; hide the browser's own outline on web.
    outlineWidth: 0,
  },
  toggle: {
    width: 44,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    // field gap is 6, the spec wants 4 below the input.
    marginTop: -2,
  },
});
```

- [ ] **Step 2: Tạo `src/components/button.tsx`**

```tsx
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** Locks the button. Pass the "Đang…" text as `label`; no spinner by design. */
  loading?: boolean;
};

export function Button({ label, onPress, loading = false }: ButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: loading, busy: loading }}
      disabled={loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.primary, opacity: loading ? 0.6 : pressed ? 0.9 : 1 },
      ]}>
      <ThemedText style={[styles.label, { color: theme.onPrimary }]}>{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: Radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 22,
  },
});
```

- [ ] **Step 3: Tạo `src/components/google-button.tsx`**

```tsx
import { Image } from 'expo-image';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Colours are fixed by Google's sign-in branding guidelines, not by the ELCA theme.
// The "G" images are cropped from Google's official asset pack and must not be tinted or resized.
const palette = {
  light: {
    fill: '#FFFFFF',
    stroke: '#747775',
    text: '#1F1F1F',
    logo: require('@/assets/images/google-g-light.png'),
  },
  dark: {
    fill: '#131314',
    stroke: '#8E918F',
    text: '#E3E3E3',
    logo: require('@/assets/images/google-g-dark.png'),
  },
};

type GoogleButtonProps = {
  onPress: () => void;
  disabled?: boolean;
};

export function GoogleButton({ onPress, disabled = false }: GoogleButtonProps) {
  const colors = palette[useColorScheme() === 'dark' ? 'dark' : 'light'];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.fill,
          borderColor: colors.stroke,
          opacity: disabled ? 0.6 : pressed ? 0.9 : 1,
        },
      ]}>
      <Image source={colors.logo} style={styles.logo} />
      <ThemedText style={[styles.label, { color: colors.text }]}>Tiếp tục với Google</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: Radius.button,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logo: {
    width: 20,
    height: 20,
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 22,
  },
});
```

- [ ] **Step 4: Tạo `src/hooks/use-auth-form.ts`**

```ts
import { useState } from 'react';

import { useSession } from '@/hooks/use-session';
import type { AuthResult } from '@/services/auth';
import type { FieldErrors } from '@/utils/auth-validation';

export function useAuthForm<V extends Record<string, string>>(
  initial: V,
  validate: (values: V) => FieldErrors<keyof V & string>,
  request: (values: V) => Promise<AuthResult>,
) {
  type Key = keyof V & string;

  const { signIn } = useSession();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<Key>>({});
  const [formError, setFormError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  function change(key: Key, value: string) {
    const next = { ...values, [key]: value };
    setValues(next);
    setFormError(undefined);
    // Only a field already showing an error is re-checked while the user types.
    if (errors[key]) setErrors({ ...errors, [key]: validate(next)[key] });
  }

  /** Sends a request without validating the form. Opens the auth gate on success. */
  async function send(pending: () => Promise<AuthResult>) {
    setSubmitting(true);
    setFormError(undefined);
    const result = await pending();

    // The gate unmounts this screen, so there is no state left to reset on success.
    if (result.ok) return signIn();

    setSubmitting(false);
    if (result.field) setErrors({ [result.field]: result.message } as FieldErrors<Key>);
    else setFormError(result.message);
  }

  /** Validates, then submits. Returns the first invalid field, or undefined when submitted. */
  function submit(): Key | undefined {
    const found = validate(values);
    setErrors(found);
    const invalid = (Object.keys(initial) as Key[]).find((key) => found[key]);
    if (!invalid) send(() => request(values));
    return invalid;
  }

  return { values, errors, formError, submitting, change, submit, send };
}
```

- [ ] **Step 5: Tạo `src/components/auth-form.tsx`**

```tsx
import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AuthFormProps = PropsWithChildren<{
  headerHeight: number;
  title: string;
  /** Form-level error, e.g. wrong credentials. Shown just above the buttons. */
  error?: string;
  /** Buttons pinned to the bottom of the screen. */
  actions: ReactNode;
}>;

export function AuthForm({ headerHeight, title, error, actions, children }: AuthFormProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <AuthHeader height={headerHeight} showBrand />

          <View style={[styles.body, { paddingBottom: bottom + Spacing.three }]}>
            {/* Capped so a scaled-up title stays inside the trough on the left of the wave. */}
            <ThemedText
              type="heading"
              accessibilityRole="header"
              maxFontSizeMultiplier={1.3}
              style={styles.title}>
              {title}
            </ThemedText>
            <View style={[styles.bar, { backgroundColor: theme.primary }]} />

            <View style={styles.fields}>{children}</View>
            <View style={styles.spacer} />
            {error ? (
              <ThemedText
                type="caption"
                themeColor="error"
                role="alert"
                accessibilityLiveRegion="polite"
                style={styles.error}>
                {error}
              </ThemedText>
            ) : null}
            <View style={styles.actions}>{actions}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

type AuthFooterLinkProps = {
  prompt: string;
  label: string;
  onPress: () => void;
};

export function AuthFooterLink({ prompt, label, onPress }: AuthFooterLinkProps) {
  const theme = useTheme();

  return (
    <View style={styles.footer}>
      <ThemedText themeColor="textSecondary" style={styles.footerText}>
        {prompt}
      </ThemedText>
      <Pressable accessibilityRole="link" hitSlop={12} onPress={onPress}>
        <ThemedText style={[styles.footerText, styles.footerLink, { color: theme.primary }]}>
          {label}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
  },
  title: {
    // Pulls the title up into the trough on the left of the wave.
    marginTop: -32,
  },
  bar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
    marginBottom: 20,
  },
  fields: {
    gap: Spacing.three,
  },
  spacer: {
    flexGrow: 1,
    minHeight: Spacing.four,
  },
  error: {
    textAlign: 'center',
    marginBottom: 12,
  },
  actions: {
    gap: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    minHeight: 44,
    // 4 + the 12 gap above = the 16 the spec asks for.
    marginTop: Spacing.one,
  },
  footerText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  footerLink: {
    fontFamily: Fonts.medium,
  },
});
```

- [ ] **Step 6: Thay toàn bộ `src/app/(auth)/sign-in.tsx`**

```tsx
import { router } from 'expo-router';
import { useRef } from 'react';
import { Pressable, StyleSheet, type TextInput } from 'react-native';

import { AuthFooterLink, AuthForm } from '@/components/auth-form';
import { Button } from '@/components/button';
import { GoogleButton } from '@/components/google-button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useAuthForm } from '@/hooks/use-auth-form';
import { useTheme } from '@/hooks/use-theme';
import * as auth from '@/services/auth';
import { validateSignIn, type SignInValues } from '@/utils/auth-validation';

export default function SignInScreen() {
  const theme = useTheme();
  const form = useAuthForm<SignInValues>(
    { identifier: '', password: '' },
    validateSignIn,
    ({ identifier, password }) => auth.signIn(identifier, password),
  );
  const refs = {
    identifier: useRef<TextInput>(null),
    password: useRef<TextInput>(null),
  };

  function submit() {
    const invalid = form.submit();
    if (invalid) refs[invalid].current?.focus();
  }

  return (
    <AuthForm
      headerHeight={240}
      title="Đăng nhập"
      error={form.formError}
      actions={
        <>
          <Button
            label={form.submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
            loading={form.submitting}
            onPress={submit}
          />
          <GoogleButton
            disabled={form.submitting}
            onPress={() => form.send(auth.signInWithGoogle)}
          />
          <AuthFooterLink
            prompt="Chưa có tài khoản?"
            label="Đăng ký"
            onPress={() => router.replace('/sign-up')}
          />
        </>
      }>
      <TextField
        ref={refs.identifier}
        label="Email hoặc số điện thoại"
        icon="person"
        placeholder="0901 234 567"
        value={form.values.identifier}
        error={form.errors.identifier}
        editable={!form.submitting}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('identifier', text)}
        onSubmitEditing={() => refs.password.current?.focus()}
      />
      <TextField
        ref={refs.password}
        label="Mật khẩu"
        icon="lock"
        secure
        value={form.values.password}
        error={form.errors.password}
        editable={!form.submitting}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        onChangeText={(text) => form.change('password', text)}
        onSubmitEditing={submit}
      />
      {/* No reset-password screen yet (out of scope in the spec), so this link has no action. */}
      <Pressable accessibilityRole="link" style={styles.forgot}>
        <ThemedText style={[styles.forgotText, { color: theme.primary }]}>Quên mật khẩu?</ThemedText>
      </Pressable>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  forgot: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    // Tightens the 16 field gap above the link.
    marginTop: -8,
  },
  forgotText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
});
```

- [ ] **Step 7: Typecheck và lint**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

- [ ] **Step 8: Kiểm tra hành vi trên web**

```bash
playwright-cli open http://localhost:8081/sign-in
playwright-cli resize 390 844
playwright-cli snapshot
playwright-cli screenshot
```

Expected ở light:

- Vùng teal cao 240, góc trên trái có biểu tượng trắng và chữ "ELCA Connect" trắng, không có họa tiết nào đè lên logo.
- Tiêu đề "Đăng nhập" nằm ở phần lõm bên trái của sóng, nằm trọn trên nền mint, có thanh gạch teal ngắn bên dưới.
- Hai field có nhãn, icon đầu dòng, viền xám xanh; field mật khẩu có nút mắt.
- Link "Quên mật khẩu?" căn phải. Nút "Đăng nhập", nút "Tiếp tục với Google" (chữ "G" 4 màu, nền trắng, viền xám) và dòng "Chưa có tài khoản? Đăng ký" ghim ở đáy.

Kiểm tra từng hành vi, mỗi lần `snapshot` lại sau khi thao tác:

Tài khoản mẫu nằm trong `src/services/auth.ts` (mảng `accounts`). Dùng số điện thoại và mật khẩu của tài khoản đó ở các bước dưới.

1. Click nút "Đăng nhập" khi form rỗng → hiện "Nhập email hoặc số điện thoại" và "Nhập mật khẩu", con trỏ ở field đầu.
2. Click field đầu, `playwright-cli type "abc"` → lỗi đổi thành "Email hoặc số điện thoại chưa đúng".
3. Sửa field đầu thành số điện thoại của tài khoản mẫu → lỗi của field này biến mất.
4. Click nút mắt → nhãn nút đổi thành "Ẩn mật khẩu".
5. Gõ một mật khẩu sai, click "Đăng nhập" → nhãn nút thành "Đang đăng nhập…", sau khoảng 1 giây nút trở lại "Đăng nhập" và ngay trên nút hiện "Email, số điện thoại hoặc mật khẩu chưa đúng". Vẫn ở màn Đăng nhập.
6. Sửa một ký tự trong field mật khẩu → dòng lỗi chung biến mất.
7. Gõ đúng mật khẩu của tài khoản mẫu, click "Đăng nhập" → sau khoảng 1 giây màn chuyển sang tab app ("Welcome to Expo").
8. Tải lại trang, vào lại `/sign-in`, click "Tiếp tục với Google" → cũng vào tab app.
9. Tải lại, vào `/sign-in`, click "Đăng ký" → sang màn Đăng ký tạm.

Đổi sang dark và chụp lại. Expected: nền `#0B213F`, input nền `#183153`, nút chính `#6FD8C8` chữ tối, nút Google nền `#131314` viền `#8E918F`, chữ "G" nằm trên nền trùng màu nút (không thấy ô vuông quanh chữ "G").

- [ ] **Step 9: Commit**

```bash
git add src/components/text-field.tsx src/components/button.tsx src/components/google-button.tsx src/components/auth-form.tsx src/hooks/use-auth-form.ts "src/app/(auth)/sign-in.tsx"
git commit -m "feat: add sign-in screen"
```

---

### Task 6: Màn Đăng ký

**Files:**
- Modify: `src/app/(auth)/sign-up.tsx` (thay toàn bộ bản tạm)

**Interfaces:**
- Consumes: `AuthForm`, `AuthFooterLink`, `Button`, `TextField`, `useAuthForm` (Task 5); `SignUpValues`, `validateSignUp`, `signUp` của `src/services/auth.ts` (Task 3).
- Produces: route `/sign-up` hoàn chỉnh.

- [ ] **Step 1: Thay toàn bộ `src/app/(auth)/sign-up.tsx`**

```tsx
import { router } from 'expo-router';
import { useRef } from 'react';
import { Keyboard, type TextInput } from 'react-native';

import { AuthFooterLink, AuthForm } from '@/components/auth-form';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { useAuthForm } from '@/hooks/use-auth-form';
import * as auth from '@/services/auth';
import { validateSignUp, type SignUpValues } from '@/utils/auth-validation';

export default function SignUpScreen() {
  const form = useAuthForm<SignUpValues>(
    { name: '', email: '', phone: '', password: '' },
    validateSignUp,
    auth.signUp,
  );
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  function submit() {
    const invalid = form.submit();
    if (!invalid) return Keyboard.dismiss();
    if (invalid === 'name') nameRef.current?.focus();
    else if (invalid === 'email') emailRef.current?.focus();
    else if (invalid === 'phone') phoneRef.current?.focus();
    else passwordRef.current?.focus();
  }

  return (
    <AuthForm
      headerHeight={160}
      title="Đăng ký"
      error={form.formError}
      actions={
        <>
          <Button
            label={form.submitting ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
            loading={form.submitting}
            onPress={submit}
          />
          <AuthFooterLink
            prompt="Đã có tài khoản?"
            label="Đăng nhập"
            onPress={() => router.replace('/sign-in')}
          />
        </>
      }>
      <TextField
        ref={nameRef}
        label="Họ và tên"
        icon="person"
        placeholder="Nguyễn Văn A"
        value={form.values.name}
        error={form.errors.name}
        editable={!form.submitting}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('name', text)}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <TextField
        ref={emailRef}
        label="Email"
        icon="mail"
        placeholder="ten@email.com"
        value={form.values.email}
        error={form.errors.email}
        editable={!form.submitting}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('email', text)}
        onSubmitEditing={() => phoneRef.current?.focus()}
      />
      <TextField
        ref={phoneRef}
        label="Số điện thoại"
        icon="call"
        placeholder="0901 234 567"
        value={form.values.phone}
        error={form.errors.phone}
        editable={!form.submitting}
        keyboardType="phone-pad"
        autoComplete="tel"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('phone', text)}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Mật khẩu"
        icon="lock"
        secure
        helper="Ít nhất 8 ký tự"
        value={form.values.password}
        error={form.errors.password}
        editable={!form.submitting}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        submitBehavior="submit"
        // react-native-web 0.21 only reads the deprecated `blurOnSubmit`, so Enter would still
        // blur this field on web. Native ignores it because `submitBehavior` wins.
        blurOnSubmit={false}
        onChangeText={(text) => form.change('password', text)}
        onSubmitEditing={submit}
      />
    </AuthForm>
  );
}
```

- [ ] **Step 2: Typecheck và lint**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: không có lỗi.

- [ ] **Step 3: Kiểm tra hành vi trên web**

```bash
playwright-cli open http://localhost:8081/sign-up
playwright-cli resize 390 844
playwright-cli snapshot
playwright-cli screenshot
```

Expected ở light: vùng teal cao 160 có logo trắng; tiêu đề "Đăng ký" có thanh gạch; 4 field theo thứ tự Họ và tên, Email, Số điện thoại, Mật khẩu; dưới field mật khẩu có dòng "Ít nhất 8 ký tự"; nút "Tạo tài khoản" và dòng "Đã có tài khoản? Đăng nhập" ở đáy; **không** có nút Google.

Kiểm tra từng hành vi:

1. Click "Tạo tài khoản" khi form rỗng → 4 lỗi: "Nhập họ và tên", "Email chưa đúng định dạng", "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0", "Mật khẩu cần ít nhất 8 ký tự". Dòng lỗi mật khẩu thay cho dòng gợi ý. Con trỏ ở field "Họ và tên".
2. Điền `Trần Thị B`, email của tài khoản mẫu (xem `accounts` trong `src/services/auth.ts`), `0912 345 678`, `12345678` → từng lỗi biến mất khi field tương ứng hợp lệ.
3. Click "Tạo tài khoản" → nhãn thành "Đang tạo tài khoản…", sau khoảng 1 giây nút trở lại "Tạo tài khoản" và dưới field Email hiện "Email này đã có tài khoản".
4. Đổi email thành `b@elca.vn`, đổi số điện thoại thành số của tài khoản mẫu, click "Tạo tài khoản" → dưới field Số điện thoại hiện "Số điện thoại này đã có tài khoản".
5. Đổi số điện thoại lại thành `0912 345 678`, click "Tạo tài khoản" → sau khoảng 1 giây vào tab app.
6. Tải lại, vào `/sign-up`, click "Đăng nhập" → sang màn Đăng nhập. Bấm quay lại của trình duyệt → về Chào mừng, không quay về Đăng ký.

Tài khoản đăng ký ở bước 5 mất sau khi tải lại trang, vì dữ liệu mock chỉ nằm trong bộ nhớ. Đây là hành vi đúng theo spec.

Thu chiều cao để kiểm tra cuộn:

```bash
playwright-cli resize 390 600
playwright-cli screenshot
```

Expected: nội dung cuộn được, không phần tử nào đè nhau, nút "Tạo tài khoản" vẫn tới được khi cuộn xuống.

Đổi sang dark, chụp lại ở 390×844: màu như màn Đăng nhập, dòng lỗi dùng `#FFB4AB`.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(auth)/sign-up.tsx"
git commit -m "feat: add sign-up screen"
```

---

### Task 7: Kiểm tra tổng thể, tài liệu và đồng bộ Stitch

**Files:**
- Modify: `CLAUDE.md` (mục Architecture)

**Interfaces:**
- Consumes: toàn bộ các task trước.

- [ ] **Step 1: Chạy toàn bộ kiểm tra tự động**

```bash
node scripts/check-auth-validation.mjs
```

```bash
node scripts/check-auth-mock.mjs
```

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npx expo-doctor
```

Expected: `auth-validation: ok` và `auth-mock: ok`; ba lệnh còn lại không báo lỗi. Nếu `expo-doctor` báo lệch phiên bản thư viện vừa cài, chạy `npx expo install --fix` rồi chạy lại.

- [ ] **Step 2: Chụp 6 ảnh đối chiếu**

Ở 390×844, chụp Chào mừng, Đăng nhập, Đăng ký, mỗi màn ở light và dark. Đối chiếu từng ảnh với mục 5 đến 8 của spec:

- Lề ngang 24, input và nút cao 52, bo input 8, bo nút 12.
- Viền input `#6D7A77` (light) / `#879391` (dark).
- Chữ trên màn khớp spec từng ký tự.
- Không phần tử nào đè nhau, không có vạch kẻ ở chân sóng.

Ghi lại mọi điểm lệch và sửa trước khi sang bước sau.

- [ ] **Step 3: Kiểm tra trên native**

Các hành vi sau bản web không thể hiện được. Chạy trên trình giả lập hoặc máy thật:

```bash
npm run android
```

Kiểm tra: status bar chữ sáng trên vùng teal; logo không bị tai thỏ che; chạm vào field mật khẩu ở màn Đăng ký thì field vẫn nằm trên bàn phím; phím "Tiếp" chuyển field, phím "Xong" gửi form; thao tác quay lại từ Đăng nhập về Chào mừng.

Nếu trên Android field bị bàn phím che: đổi `behavior` của `KeyboardAvoidingView` trong `src/components/auth-form.tsx` từ `Platform.OS === 'ios' ? 'padding' : undefined` thành `'padding'` và kiểm tra lại.

Nếu không có trình giả lập hoặc máy thật: ghi rõ trong báo cáo là bước này **chưa được kiểm tra**.

- [ ] **Step 4: Cập nhật `CLAUDE.md`**

Trong mục `## Architecture`, thay gạch đầu dòng bắt đầu bằng "`src/app/_layout.tsx` is the root." bằng 3 dòng sau:

```markdown
- `src/app/_layout.tsx` is the root. It loads Lexend, wraps the app in a React Navigation `ThemeProvider` built from `Colors`, plus `SessionProvider` and `AnimatedSplashOverlay`, and renders a `Stack` with two `Stack.Protected` groups: the `(auth)` screens when signed out, the `(app)` group when signed in.
- `src/app/(app)/_layout.tsx` renders `AppTabs`. The tab bar is a component (`src/components/app-tabs`), not the `(tabs)` route-group convention.
- Auth state lives in `src/hooks/use-session.tsx` (in memory only, no persistence yet). There is no auth API yet: screens call `src/services/auth.ts`, a mock with an in-memory account list (one demo account in the `accounts` array). To wire the real API, replace the bodies of its `signIn` / `signUp` / `signInWithGoogle` and keep their signatures.
- The two auth forms share `src/components/auth-form.tsx` and `src/hooks/use-auth-form.ts`; validation rules are pure functions in `src/utils/auth-validation.ts`.
```

Trong mục `## Project: Hệ thống ELCA (Stitch)`, thay gạch đầu dòng bắt đầu bằng "**Typography:**" và gạch đầu dòng bắt đầu bằng "**Open conflict:**" bằng 2 dòng sau:

```markdown
- **Typography:** Lexend only, for numbers and metrics too. The Stitch design system v2 names Outfit, but Outfit has no Vietnamese glyphs (ơ, ư, ệ, ừ and most accented letters fall back to another face), so the app uses Lexend; read "Outfit" in Stitch output as Lexend. v2 still bans Geist Mono, Inter, Roboto and serifs. Elderly screens use body ≥ 18px and line height 1.8.
- **Open conflict:** the project-level theme (`get_project`) still lists Geist Mono for metric labels and the design system asset v2 lists Outfit. Follow v2 with Lexend in place of Outfit unless told otherwise.
```

Trong mục `## Commands`, thêm một dòng vào cuối danh sách:

```markdown
- `node scripts/check-auth-validation.mjs` and `node scripts/check-auth-mock.mjs` run the auth checks (plain Node, no test runner).
```

- [ ] **Step 5: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: describe auth gate and session in CLAUDE.md"
```

- [ ] **Step 6: Đồng bộ Stitch**

Dùng Stitch MCP `generate_screen_from_text` cho dự án `508311047530453086`, thiết bị mobile, design system `assets/5b1af7239e13494188b2297d98189d6e`. Tạo 3 màn bằng 3 mô tả sau, mỗi mô tả một lần gọi:

1. Tiêu đề màn "Chào mừng - ELCA Connect (v2)":

   > Mobile welcome screen, 390px wide. Top 60% is a solid teal (#00685d) area with a sparse pattern of outlined white medical crosses and hearts at 22% opacity, in mixed sizes and slight rotations, about two crosses per heart. The teal area ends in a smooth wave: high on the left, dipping at two thirds of the width, rising slightly at the right edge. Below the wave, on mint background #F4FAF9 with 24px side padding: the ELCA heart logo mark 40px with the wordmark "ELCA" in deep navy #001b3c and "Connect" in teal; heading "Kết nối chăm sóc, gắn kết yêu thương" in Lexend Bold 28px; body text "Theo dõi sức khỏe, thuốc và cảnh báo của người thân ở một nơi." in Lexend 16px; at the bottom right the label "Bắt đầu" next to a 56px teal circular button with a white arrow. No navigation bar, no other elements.

2. Tiêu đề màn "Đăng nhập - ELCA Connect (v2)":

   > Mobile sign-in screen, 390px wide. A 240px tall teal (#00685d) header with the same outlined cross and heart pattern and the same wave bottom edge; white ELCA logo mark and white "ELCA Connect" wordmark at the top left. On mint background #F4FAF9 with 24px side padding: title "Đăng nhập" in Lexend Bold 28px sitting in the trough at the left of the wave, with a short 36x4px teal bar under it. Two fields with labels above: "Email hoặc số điện thoại" with a person icon and placeholder "0901 234 567"; "Mật khẩu" with a lock icon and an eye toggle. Inputs are 52px tall, white, 8px radius, 1px #6D7A77 border. A right-aligned teal link "Quên mật khẩu?". Pinned at the bottom: a 52px teal primary button "Đăng nhập" with 12px radius; a 52px white button with a 1px #747775 border, the four-colour Google G and the text "Tiếp tục với Google"; a centred line "Chưa có tài khoản? Đăng ký" with "Đăng ký" in teal. No checkbox, no navigation bar, no toast.

3. Tiêu đề màn "Đăng ký - ELCA Connect (v2)":

   > Mobile sign-up screen, 390px wide. A 160px tall teal (#00685d) header with the outlined cross and heart pattern, wave bottom edge, white ELCA logo mark and white "ELCA Connect" wordmark at the top left. On mint background #F4FAF9 with 24px side padding: title "Đăng ký" in Lexend Bold 28px with a short teal bar under it. Four fields with labels above, 16px apart: "Họ và tên" (person icon, placeholder "Nguyễn Văn A"), "Email" (mail icon, placeholder "ten@email.com"), "Số điện thoại" (phone icon, placeholder "0901 234 567"), "Mật khẩu" (lock icon, eye toggle, helper text "Ít nhất 8 ký tự" below). Inputs are 52px tall, white, 8px radius, 1px #6D7A77 border. Pinned at the bottom: a 52px teal primary button "Tạo tài khoản" with 12px radius; a centred line "Đã có tài khoản? Đăng nhập" with "Đăng nhập" in teal. No Google button, no navigation bar.

Sau khi tạo, gọi `list_screens` để xác nhận 3 màn mới có mặt. Stitch có thể không vẽ đúng đường sóng và họa tiết; khi lệch nhau, spec là chuẩn. Không xóa hai màn auth cũ trong Stitch; báo người dùng tên hai màn cũ để họ tự quyết định ẩn hay giữ.

- [ ] **Step 7: Báo cáo**

Báo cho người dùng: lệnh nào đã chạy và kết quả, 6 ảnh chụp, bước nào chưa kiểm tra được (native), và các điểm lệch so với spec nếu còn.
