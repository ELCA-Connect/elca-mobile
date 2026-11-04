import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { NotificationBanner, type BannerMessage } from '@/components/notification-banner';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openFromPush } from '@/services/notification-links';
import { resetAiDraft } from '@/services/ai-draft';
import { startPush } from '@/services/push';
import { refreshUnread } from '@/services/unread';

// Every signed-in route lives in this folder, and the root layout guards the folder as a whole,
// so a new screen here cannot be opened while signed out. Only header options are listed below.
export default function AppLayout() {
  const theme = useTheme();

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
    refreshUnread();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    const stopPush = startPush({
      // Android shows nothing for a push while the app is open, so the app does.
      onForeground: (message) => {
        refreshUnread();
        const title = message.notification?.title;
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
  }, []);

  return (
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
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
