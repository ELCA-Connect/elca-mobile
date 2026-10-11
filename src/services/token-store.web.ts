// SecureStore has no web implementation, and a refresh token must not sit in localStorage.
// ponytail: memory only, so a reload signs the web build out. The web build is for layout checks.
let stored: string | null = null;

export const read = async () => stored;

export const write = async (refreshToken: string) => {
  stored = refreshToken;
};

export const clear = async () => {
  stored = null;
};
