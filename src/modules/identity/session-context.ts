import { createContext, useContext } from "react";

export interface SessionState {
  signedIn: boolean;
  ready: boolean;
  recovery: boolean;
}

export const SessionContext = createContext<SessionState>({
  signedIn: false,
  ready: false,
  recovery: false,
});

export function useSession() {
  return useContext(SessionContext);
}
