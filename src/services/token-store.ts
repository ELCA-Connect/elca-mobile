import * as SecureStore from 'expo-secure-store';

// Only the refresh token is written to the device (Keychain on iOS, Keystore-encrypted
// preferences on Android). The access token stays in memory and is re-issued from the refresh
// token after a restart, which also keeps the stored value well under the Keychain size limit.
const KEY = 'elca.refresh-token';

export const read = () => SecureStore.getItemAsync(KEY);
export const write = (refreshToken: string) => SecureStore.setItemAsync(KEY, refreshToken);
export const clear = () => SecureStore.deleteItemAsync(KEY);
