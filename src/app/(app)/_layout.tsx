import { Stack, useRootNavigationState } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { NotificationBanner, type BannerMessage } from '@/components/notification-banner';
import { WearableDemoProvider } from '@/components/wearable-demo';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openFromPush } from '@/services/notification-links';
import { resetAiDraft } from '@/services/ai-draft';
import { startPush } from '@/services/push';
import { refreshUnread } from '@/services/unread';
import { notificationTarget } from '@/utils/notifications';

// Every signed-in route lives in this folder, and the root layout guards the folder as a whole,
// so a new screen here cannot be opened while signed out. Only header options are listed below.
export default function AppLayout() {
  const theme = useTheme();
  const navigationReady = Boolean(useRootNavigationState()?.key);

  const formHeader = {
    headerShown: true,
    // Not shown next to the arrow, but it is what a screen reader calls the back button.
    headerBackTitle: 'Hồ sơ',
    headerBackButtonDisplayMode: 'minimal',
    headerTintColor: theme.text,
    headerTitleStyle: { fontFamily: Fonts.bold },
  } as const;

  const [banner, setBanner] = useState<BannerMessage>();

  // The bell's count, read now and on every return to the foreground; and the pushes.
  useEffect(() => {
    if (!navigationReady) return;
    refreshUnread();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    const stopPush = startPush({
      // Android shows nothing for a push while the app is open, so the app does.
      onForeground: (message) => {
        refreshUnread();
        const emergency = notificationTarget(message.data).kind === 'emergencyAlert';
        const dataTitle = message.data?.title;
        const title = message.notification?.title || (emergency && (typeof dataTitle === 'string' && dataTitle.trim()
          ? dataTitle : message.data?.type === 'SOS_ALERT' ? 'Cảnh báo SOS' : 'Cảnh báo té ngã'));
        if (title) {
          setBanner({ id: Date.now(), title, body: message.notification?.body, data: message.data });
        }
      },
      onOpen: openFromPush,
    });
    return () => {
      subscription.remove();
      stopPush();
      resetAiDraft();
    };
  }, [navigationReady]);

  return (
    <WearableDemoProvider>
    <View style={styles.flex}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        {/* Pushed over the tabs, with the stack's own header for the title and the way back. */}
        <Stack.Screen name="edit-profile" options={{ ...formHeader, title: 'Thông tin cá nhân' }} />
        <Stack.Screen name="notification-devices" options={{ ...formHeader, title: 'Thông báo & thiết bị' }} />
        <Stack.Screen name="ai/index" options={{ ...formHeader, title: 'Elly' }} />
        <Stack.Screen name="ai/new" options={{ ...formHeader, title: 'Cuộc trò chuyện mới' }} />
        <Stack.Screen name="ai/[conversationId]" options={{ ...formHeader, title: 'Elly' }} />
        <Stack.Screen name="elder/new" options={{ ...formHeader, title: 'Thêm người thân' }} />
        {/* "Sửa" in the header is set by the screen, which knows the user's role. */}
        <Stack.Screen
          name="elder/[id]/index"
          options={{ ...formHeader, title: 'Hồ sơ người thân' }}
        />
        <Stack.Screen name="elder/[id]/edit" options={{ ...formHeader, title: 'Sửa hồ sơ' }} />
        <Stack.Screen
          name="elder/[id]/members/[memberId]"
          options={{ ...formHeader, title: 'Quyền thành viên' }}
        />
        <Stack.Screen
          name="elder/[id]/invite"
          options={{ ...formHeader, title: 'Mời người cùng theo dõi' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/[medicationId]/index"
          options={{ ...formHeader, title: 'Chi tiết thuốc' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/[medicationId]/schedules/new"
          options={{ ...formHeader, title: 'Thêm lịch uống' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/[medicationId]/schedules/[scheduleId]"
          options={{ ...formHeader, title: 'Sửa lịch uống' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/new"
          options={{ ...formHeader, title: 'Thêm thuốc' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/[medicationId]/edit"
          options={{ ...formHeader, title: 'Sửa thuốc' }}
        />
        <Stack.Screen
          name="elder/[id]/medications/index"
          options={{ ...formHeader, title: 'Thuốc tạm ngừng và lưu trữ' }}
        />
        {/* "Sửa" in the header is set by the screen, which knows the user's role. */}
        <Stack.Screen
          name="elder/[id]/appointments/[appointmentId]/index"
          options={{ ...formHeader, title: 'Chi tiết lịch khám' }}
        />
        <Stack.Screen
          name="elder/[id]/appointments/new"
          options={{ ...formHeader, title: 'Thêm lịch khám' }}
        />
        <Stack.Screen
          name="elder/[id]/appointments/[appointmentId]/edit"
          options={{ ...formHeader, title: 'Sửa lịch khám' }}
        />
        {/* "Đọc tất cả" in the header is set by the screen, which knows the unread count. */}
        <Stack.Screen name="notifications" options={{ ...formHeader, title: 'Thông báo', headerBackTitle: 'Quay lại' }} />
        <Stack.Screen name="elder/[id]/wearables/index" options={{ ...formHeader, title: 'Vòng tay', headerBackTitle: 'Quay lại' }} />
        <Stack.Screen name="elder/[id]/wearables/new" options={{ ...formHeader, title: 'Đăng ký vòng tay', headerBackTitle: 'Vòng tay' }} />
        <Stack.Screen name="elder/[id]/wearables/device/[deviceId]" options={{ ...formHeader, title: 'Chi tiết vòng tay', headerBackTitle: 'Vòng tay' }} />
        <Stack.Screen name="elder/[id]/device-alerts/index" options={{ ...formHeader, title: 'Cảnh báo thiết bị', headerBackTitle: 'Quay lại' }} />
        <Stack.Screen name="elder/[id]/device-alerts/[alertId]" options={{ ...formHeader, title: 'Chi tiết cảnh báo', headerBackTitle: 'Cảnh báo thiết bị' }} />
      </Stack>
      {banner ? (
        <NotificationBanner
          message={banner}
          onOpen={() => {
            setBanner(undefined);
            openFromPush(banner.data);
          }}
          onClose={() => setBanner(undefined)}
        />
      ) : null}
    </View>
    </WearableDemoProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
