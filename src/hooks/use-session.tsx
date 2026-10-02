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
