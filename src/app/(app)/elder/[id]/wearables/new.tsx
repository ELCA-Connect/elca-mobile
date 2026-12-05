import { Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Keyboard, type TextInputInstance } from 'react-native';

import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { useWearableCredential, WearableCredential, WearableDemoScreen, WearableProfileScreen } from '@/components/wearable-demo';
import { healthDemoEnabled } from '@/constants/env';
import { listWearableDevices, registerWearableDevice } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { normalizeDeviceCode, validateWearable, type DemoDevice, type DeviceDraft } from '@/utils/wearable-demo';
import { buildWearableBody, validateWearableForm, wearableFieldErrors, type WearableValues } from '@/utils/wearable-form';

export default function RegisterWearableScreen() {
  if (!healthDemoEnabled) return <WearableProfileScreen>{(elder, profileReady) => elder.currentUserRole === 'OWNER'
    ? <RegisterForm key={elder.id} id={elder.id} canSubmit={profileReady} />
    : <Redirect href={{ pathname: '/elder/[id]/wearables', params: { id: elder.id } }} />}</WearableProfileScreen>;
  return (
    <WearableDemoScreen>
      {({ elder, data, editable, update }) => editable ? (
        <RegisterForm key={elder.id} id={elder.id} demo={{ devices: data.devices,
          register: (draft) => update({ type: 'register', draft, at: Date.now() }) }} />
      ) : <Redirect href={{ pathname: '/elder/[id]/wearables', params: { id: elder.id } }} />}
    </WearableDemoScreen>
  );
}

function RegisterForm({ id, demo, canSubmit = true }: { id: string; canSubmit?: boolean;
  demo?: { devices: DemoDevice[]; register: (draft: DeviceDraft) => void };
}) {
  const [draft, setDraft] = useState<WearableValues>({ displayName: '', hardwareUid: '', firmwareVersion: '' });
  const [errors, setErrors] = useState<ReturnType<typeof validateWearableForm>>({});
  const [failure, setFailure] = useState<string>();
  const [busy, setBusy] = useState(false);
  const credential = useWearableCredential<{ deviceId: string; token: string }>();
  const [recoveredId, setRecoveredId] = useState<string>();
  const nameInput = useRef<TextInputInstance>(null);
  const codeInput = useRef<TextInputInstance>(null);
  const firmwareInput = useRef<TextInputInstance>(null);
  const submitting = useRef(false);

  function change(field: keyof WearableValues, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setFailure(undefined);
    setRecoveredId(undefined);
  }

  function openDevice(deviceId: string) {
    router.replace({ pathname: '/elder/[id]/wearables/device/[deviceId]', params: { id, deviceId } });
  }

  function showFields(next: typeof errors) {
    setErrors(next);
    if (next.displayName) nameInput.current?.focus();
    else if (next.hardwareUid) codeInput.current?.focus();
    else if (next.firmwareVersion) firmwareInput.current?.focus();
  }

  async function save() {
    if (submitting.current || !canSubmit) return;
    const demoDraft = { name: draft.displayName, code: draft.hardwareUid };
    const demoErrors = demo && validateWearable(demoDraft, demo.devices);
    const next: typeof errors = demoErrors ? { displayName: demoErrors.name, hardwareUid: demoErrors.code } : validateWearableForm(draft);
    showFields(next);
    if (next.displayName || next.hardwareUid || next.firmwareVersion) return;
    Keyboard.dismiss();
    if (demo) {
      demo.register(demoDraft);
      openDevice(normalizeDeviceCode(demoDraft.code));
      return;
    }
    submitting.current = true;
    setBusy(true);
    setFailure(undefined);
    const body = buildWearableBody(draft);
    const visit = credential.begin();
    try {
      const result = await registerWearableDevice(id, body);
      if (!result.deviceToken || !credential.reveal(visit, { deviceId: result.deviceId, token: result.deviceToken })) {
        setRecoveredId(result.deviceId);
        setFailure('Vòng tay đã được đăng ký. Mở chi tiết để cấp token nếu cần.');
      }
    } catch (error) {
      if (!(error instanceof ApiError) || error.status >= 500) {
        const devices = await listWearableDevices(id).catch(() => []);
        const recovered = devices.find(({ hardwareUid }) => hardwareUid === body.hardwareUid);
        if (recovered) {
          setRecoveredId(recovered.deviceId);
          setFailure('Vòng tay đã có trong danh sách. Mở chi tiết để cấp token nếu cần.');
        } else setFailure('Chưa xác nhận được kết quả đăng ký. Kiểm tra danh sách vòng tay trước khi gửi lại.');
      } else {
        const fields = wearableFieldErrors(error);
        if (Object.keys(fields).length) showFields(fields);
        else setFailure(errorMessage(error));
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <TextField ref={nameInput} label="Tên vòng tay" placeholder="Vòng tay của bà" value={draft.displayName}
        onChangeText={(name) => change('displayName', name)} error={errors.displayName} maxLength={demo ? 80 : 100} editable={!busy}
        returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => codeInput.current?.focus()} />
      <TextField ref={codeInput} label="Mã thiết bị" placeholder={demo ? 'ELCA-101' : 'A1:B2:C3:D4:E5:F6'} value={draft.hardwareUid}
        onChangeText={(code) => change('hardwareUid', code)} error={errors.hardwareUid} maxLength={demo ? 32 : 64} editable={!busy}
        autoCapitalize="characters" autoCorrect={false} returnKeyType={demo ? 'done' : 'next'}
        submitBehavior={demo ? undefined : 'submit'} onSubmitEditing={demo ? save : () => firmwareInput.current?.focus()} />
      {!demo && <TextField ref={firmwareInput} label="Phiên bản firmware (tùy chọn)" placeholder="1.0.0"
        value={draft.firmwareVersion} onChangeText={(value) => change('firmwareVersion', value)} error={errors.firmwareVersion}
        editable={!busy} maxLength={50} autoCorrect={false} autoCapitalize="none" returnKeyType="done" onSubmitEditing={save} />}
      {failure && <ThemedText type="caption" themeColor="error" accessibilityRole="alert">{failure}</ThemedText>}
      {recoveredId ? <Button label="Mở chi tiết vòng tay" onPress={() => openDevice(recoveredId)} />
        : <Button label={busy ? 'Đang lưu…' : 'Đăng ký vòng tay'} loading={busy} disabled={!canSubmit} onPress={save} />}
      {credential.value && <WearableCredential token={credential.value.token} onClose={() => {
        const deviceId = credential.value?.deviceId;
        credential.clear();
        if (deviceId) openDevice(deviceId);
      }} />}
    </>
  );
}
