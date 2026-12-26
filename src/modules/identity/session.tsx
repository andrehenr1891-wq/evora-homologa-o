import type { ReactNode } from "react";
import { SessionContext } from "./session-context";

export function SessionProvider({
  signedIn,
  ready,
  recovery,
  children,
}: {
  signedIn: boolean;
  ready: boolean;
  recovery: boolean;
  children: ReactNode;
}) {
  return (
    <SessionContext.Provider value={{ signedIn, ready, recovery }}>
      {children}
    </SessionContext.Provider>
  );
}
