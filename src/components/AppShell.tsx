'use client';
import Sidebar from './Sidebar';
import { TenantProvider } from '@/lib/TenantContext';
import type { Session } from '@/lib/auth';

export default function AppShell({ session, children }: { session: Session; children: React.ReactNode }) {
  return (
    <TenantProvider value={session}>
      <div style={{ display: 'flex', minHeight: '100vh' }}>
        <Sidebar />
        <main style={{
          marginLeft: '240px',
          flex: 1,
          minHeight: '100vh',
          background: '#F5F7FA',
          overflowX: 'hidden',
        }}>
          {children}
        </main>
      </div>
    </TenantProvider>
  );
}
