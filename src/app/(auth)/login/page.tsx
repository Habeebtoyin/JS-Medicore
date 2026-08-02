'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        router.push('/dashboard');
        router.refresh();
      } else {
        setError(data.error || 'Invalid email or password');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0A1628 0%, #1a2d4f 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    }}>
      <div style={{
        display: 'flex',
        width: '100%',
        maxWidth: '900px',
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: '0 30px 100px rgba(0,0,0,0.5)',
      }}>
        {/* Left — Branding */}
        <div style={{
          flex: 1,
          background: 'linear-gradient(180deg, #1E88E5 0%, #1565C0 100%)',
          padding: '56px 48px',
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}>
          <div style={{ marginBottom: '28px' }}>
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect width="56" height="56" rx="14" fill="rgba(255,255,255,0.18)"/>
              <rect x="23" y="10" width="10" height="36" rx="3" fill="white"/>
              <rect x="10" y="23" width="36" height="10" rx="3" fill="white"/>
            </svg>
          </div>
          <h1 style={{ fontSize: '34px', fontWeight: 700, marginBottom: '12px', lineHeight: 1.2 }}>MediCore HMS</h1>
          <p style={{ fontSize: '15px', opacity: 0.85, lineHeight: 1.7, marginBottom: '44px' }}>
            Complete multi-tenant hospital management platform for modern healthcare.
          </p>
          {[
            { icon: '🏥', text: 'One platform, unlimited hospitals' },
            { icon: '🔐', text: 'Role-based access control' },
            { icon: '📊', text: 'Real-time operational dashboards' },
            { icon: '💊', text: 'Patients, Doctors & Billing' },
          ].map(({ icon, text }) => (
            <div key={text} style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '14px', fontSize: '14px', opacity: 0.9 }}>
              <span style={{ fontSize: '20px' }}>{icon}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>

        {/* Right — Form */}
        <div style={{
          width: '400px',
          background: '#ffffff',
          padding: '56px 44px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}>
          <h2 style={{ fontSize: '26px', fontWeight: 700, color: '#0A1628', marginBottom: '6px' }}>Welcome back</h2>
          <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '36px' }}>Sign in to your hospital account</p>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '7px' }}>Email address</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="admin@hospital.com"
                style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #E5E7EB', borderRadius: '9px', fontSize: '14px', fontFamily: 'inherit', outline: 'none', transition: 'border-color 0.15s' }}
                onFocus={e => (e.target.style.borderColor = '#1E88E5')}
                onBlur={e => (e.target.style.borderColor = '#E5E7EB')}
              />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#374151', marginBottom: '7px' }}>Password</label>
              <input
                type="password" value={password} onChange={e => setPassword(e.target.value)}
                required placeholder="••••••••"
                style={{ width: '100%', padding: '11px 14px', border: '1.5px solid #E5E7EB', borderRadius: '9px', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
                onFocus={e => (e.target.style.borderColor = '#1E88E5')}
                onBlur={e => (e.target.style.borderColor = '#E5E7EB')}
              />
            </div>

            {error && (
              <div style={{ background: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '9px', padding: '11px 14px', fontSize: '13px', color: '#DC2626', marginBottom: '20px' }}>
                ⚠️ {error}
              </div>
            )}

            <button type="submit" disabled={loading} style={{
              width: '100%', padding: '13px', background: loading ? '#93C5FD' : '#1E88E5',
              color: 'white', border: 'none', borderRadius: '9px', fontSize: '15px',
              fontWeight: 600, cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', transition: 'background 0.15s',
            }}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div style={{ marginTop: '28px', padding: '14px 16px', background: '#F8FAFC', borderRadius: '10px', border: '1px dashed #CBD5E1' }}>
            <p style={{ fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '5px' }}>🔑 First time?</p>
            <p style={{ fontSize: '12px', color: '#64748B', lineHeight: 1.5 }}>Provision a hospital first using<br/>POST /api/admin/provision with your ADMIN_SECRET.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
