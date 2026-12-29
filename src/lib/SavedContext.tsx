import { createContext, useContext, type ReactNode } from 'react';
import { useSaved } from './saved';

type Ctx = ReturnType<typeof useSaved>;
const SavedCtx = createContext<Ctx>({ ids: [], toggle: () => {} });
export const useSavedItems = () => useContext(SavedCtx);
export function SavedProvider({ value, children }: { value: Ctx; children: ReactNode }) {
  return <SavedCtx.Provider value={value}>{children}</SavedCtx.Provider>;
}
