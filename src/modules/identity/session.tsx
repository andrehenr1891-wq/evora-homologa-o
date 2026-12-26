import { createContext,useContext,type ReactNode } from 'react';
export const SessionContext=createContext<{signedIn:boolean;ready:boolean;recovery:boolean}>({signedIn:false,ready:false,recovery:false});
export const useSession=()=>useContext(SessionContext);
export function SessionProvider({signedIn,ready,recovery,children}:{signedIn:boolean;ready:boolean;recovery:boolean;children:ReactNode}){return <SessionContext.Provider value={{signedIn,ready,recovery}}>{children}</SessionContext.Provider>}
