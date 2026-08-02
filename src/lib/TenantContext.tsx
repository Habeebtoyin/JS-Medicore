'use client';
import { createContext, useContext, ReactNode } from 'react';
import type { Session } from './auth';

const TenantContext = createContext<Session | null>(null);

export function TenantProvider({ value, children }: { value: Session; children: ReactNode }) {
  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useSession(): Session {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useSession must be used inside TenantProvider');
  return ctx;
}
