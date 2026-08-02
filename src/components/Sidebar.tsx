'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Calendar,
  Building2,
  Receipt,
  Activity,
  Cross,
  LogOut,
} from 'lucide-react';
import { useSession } from '@/lib/TenantContext';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/patients', label: 'Patients', icon: Users },
  { href: '/doctors', label: 'Doctors', icon: Stethoscope },
  { href: '/appointments', label: 'Appointments', icon: Calendar },
  { href: '/wards', label: 'Wards', icon: Building2 },
  { href: '/billing', label: 'Billing', icon: Receipt },
];

function formatRole(role: string): string {
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function Sidebar() {
  const pathname = usePathname();
  const session = useSession();

  async function handleLogout() {
    await fetch('/auth/logout', { method: 'POST' });
    window.location.href = '/login';
  }

  return (
    <aside
      style={{
        width: '240px',
        minWidth: '240px',
        background: '#0A1628',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 50,
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* Logo */}
      <div
        style={{
          padding: '24px 20px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              background: 'linear-gradient(135deg, #1E88E5 0%, #00BFA5 100%)',
              borderRadius: '10px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Cross size={18} color="#fff" strokeWidth={2.5} />
          </div>
          <div>
            <div
              style={{
                color: '#FFFFFF',
                fontSize: '15px',
                fontWeight: 700,
                letterSpacing: '-0.3px',
                lineHeight: 1.2,
              }}
            >
              MediCore
            </div>
            <div style={{ color: '#4A6FA0', fontSize: '11px', fontWeight: 500, marginTop: '1px' }}>
              {session.tenant.name}
            </div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '12px 12px', overflowY: 'auto' }}>
        <div
          style={{
            fontSize: '10px',
            fontWeight: 600,
            letterSpacing: '0.08em',
            color: '#2D4A6E',
            textTransform: 'uppercase',
            padding: '8px 8px 6px',
            marginBottom: '4px',
          }}
        >
          Main Menu
        </div>
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 10px',
                borderRadius: '8px',
                marginBottom: '2px',
                textDecoration: 'none',
                transition: 'all 0.15s ease',
                background: isActive ? 'rgba(30, 136, 229, 0.15)' : 'transparent',
                borderLeft: isActive ? '3px solid #1E88E5' : '3px solid transparent',
                color: isActive ? '#5BB4FF' : '#6B89B0',
              }}
            >
              <Icon
                size={17}
                color={isActive ? '#5BB4FF' : '#4A6FA0'}
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span
                style={{
                  fontSize: '13.5px',
                  fontWeight: isActive ? 600 : 500,
                  letterSpacing: '-0.1px',
                }}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom status */}
      <div
        style={{
          padding: '16px 20px',
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <div
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#00BFA5',
              boxShadow: '0 0 6px rgba(0, 191, 165, 0.6)',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ color: '#4A6FA0', fontSize: '11px', fontWeight: 500 }}>System Status</div>
            <div style={{ color: '#00BFA5', fontSize: '11px', fontWeight: 600 }}>All systems online</div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <div
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #1E3A5F 0%, #1E88E5 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Activity size={14} color="#FFFFFF" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#FFFFFF', fontSize: '12px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {session.user.firstName} {session.user.lastName}
            </div>
            <div style={{ color: '#4A6FA0', fontSize: '11px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {formatRole(session.user.role)}
            </div>
          </div>
        </div>

        {/* Logout button */}
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            width: '100%',
            marginTop: '10px',
            padding: '8px 10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '7px',
            color: '#6B89B0',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(239,83,80,0.12)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(239,83,80,0.3)';
            (e.currentTarget as HTMLButtonElement).style.color = '#EF5350';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)';
            (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.08)';
            (e.currentTarget as HTMLButtonElement).style.color = '#6B89B0';
          }}
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
