'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Calendar,
  BedDouble,
  Receipt,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';
import StatsCard from '@/components/StatsCard';
import StatusBadge from '@/components/StatusBadge';
import { getDashboardStats, getAppointments, DashboardStats, Appointment } from '@/lib/api';

function BedOccupancyBar({ available, occupied }: { available: number; occupied: number }) {
  const [animated, setAnimated] = useState(false);
  const total = available + occupied;
  const occupancyPct = total > 0 ? Math.round((occupied / total) * 100) : 0;
  const color = occupancyPct >= 90 ? '#EF5350' : occupancyPct >= 70 ? '#FFA726' : '#00BFA5';

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 200);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E8EDF2',
        padding: '22px 24px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px' }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 600, color: '#7A8EA8', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            Bed Occupancy
          </div>
          <div style={{ fontSize: '28px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.5px', marginTop: '2px' }}>
            {occupancyPct}%{' '}
            <span style={{ fontSize: '14px', fontWeight: 500, color: '#9AAFC2' }}>capacity used</span>
          </div>
        </div>
        <div
          style={{
            width: '52px',
            height: '52px',
            borderRadius: '12px',
            background: `${color}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BedDouble size={22} color={color} strokeWidth={1.8} />
        </div>
      </div>

      {/* Main bar */}
      <div
        style={{
          height: '12px',
          background: '#EEF2F7',
          borderRadius: '999px',
          overflow: 'hidden',
          marginBottom: '12px',
        }}
      >
        <div
          style={{
            height: '100%',
            width: animated ? `${occupancyPct}%` : '0%',
            background: `linear-gradient(90deg, ${color}CC 0%, ${color} 100%)`,
            borderRadius: '999px',
            transition: 'width 1.2s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: color }} />
          <span style={{ fontSize: '12.5px', color: '#7A8EA8' }}>
            <span style={{ fontWeight: 700, color: '#0A1628' }}>{occupied}</span> Occupied
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '3px', background: '#EEF2F7' }} />
          <span style={{ fontSize: '12.5px', color: '#7A8EA8' }}>
            <span style={{ fontWeight: 700, color: '#0A1628' }}>{available}</span> Available
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '12.5px', color: '#7A8EA8' }}>
            <span style={{ fontWeight: 700, color: '#0A1628' }}>{total}</span> Total
          </span>
        </div>
      </div>

      {/* Ward mini bars */}
      <div style={{ marginTop: '20px', borderTop: '1px solid #F0F4F8', paddingTop: '16px' }}>
        <div style={{ fontSize: '11px', fontWeight: 600, color: '#9AAFC2', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>
          By Ward Type
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {[
            { label: 'General', pct: 65, color: '#1E88E5' },
            { label: 'ICU', pct: 87, color: '#EF5350' },
            { label: 'Surgical', pct: 60, color: '#FFA726' },
            { label: 'Maternity', pct: 55, color: '#AB47BC' },
            { label: 'Pediatric', pct: 42, color: '#00BFA5' },
          ].map(({ label, pct, color: c }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12px', color: '#7A8EA8', width: '70px', flexShrink: 0 }}>{label}</span>
              <div
                style={{
                  flex: 1,
                  height: '6px',
                  background: '#EEF2F7',
                  borderRadius: '999px',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: animated ? `${pct}%` : '0%',
                    background: c,
                    borderRadius: '999px',
                    transition: `width 1.4s cubic-bezier(0.4, 0, 0.2, 1) ${Math.random() * 0.3}s`,
                  }}
                />
              </div>
              <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#0A1628', width: '32px', textAlign: 'right' }}>
                {pct}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return iso;
  }
}

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const isTomorrow = d.toDateString() === new Date(today.getTime() + 86400000).toDateString();
    if (isToday) return 'Today';
    if (isTomorrow) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return iso;
  }
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDashboardStats(), getAppointments()])
      .then(([s, a]) => {
        setStats(s);
        setAppointments(a.slice(0, 6));
      })
      .finally(() => setLoading(false));
  }, []);

  const scheduledAppts = appointments.filter((a) => a.status === 'scheduled');
  const completedAppts = appointments.filter((a) => a.status === 'completed');

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1400px' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginBottom: '4px' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.5px' }}>
            Clinical Dashboard
          </h1>
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              padding: '2px 8px',
              background: 'rgba(0, 191, 165, 0.1)',
              color: '#00897B',
              borderRadius: '999px',
              letterSpacing: '0.04em',
            }}
          >
            LIVE
          </span>
        </div>
        <p style={{ color: '#7A8EA8', fontSize: '13.5px' }}>
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <StatsCard
          label="Total Patients"
          value={loading ? '—' : stats?.totalPatients ?? 0}
          icon={Users}
          iconColor="#1E88E5"
          iconBg="rgba(30, 136, 229, 0.1)"
          accentColor="#1E88E5"
          trend={{ value: 4.2, label: 'vs last month' }}
        />
        <StatsCard
          label="Today's Appointments"
          value={loading ? '—' : stats?.todayAppointments ?? 0}
          icon={Calendar}
          iconColor="#FFA726"
          iconBg="rgba(255, 167, 38, 0.1)"
          accentColor="#FFA726"
          trend={{ value: 2.8, label: 'vs yesterday' }}
        />
        <StatsCard
          label="Available Beds"
          value={loading ? '—' : stats?.availableBeds ?? 0}
          icon={BedDouble}
          iconColor="#00BFA5"
          iconBg="rgba(0, 191, 165, 0.1)"
          accentColor="#00BFA5"
          trend={{ value: -1.5, label: 'vs this morning' }}
        />
        <StatsCard
          label="Pending Bills"
          value={loading ? '—' : stats?.pendingBills ?? 0}
          icon={Receipt}
          iconColor="#EF5350"
          iconBg="rgba(239, 83, 80, 0.1)"
          accentColor="#EF5350"
          trend={{ value: -8.3, label: 'vs last week' }}
        />
      </div>

      {/* Two column layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 440px', gap: '20px', alignItems: 'start' }}>
        {/* Appointments */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E8EDF2',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              padding: '18px 20px',
              borderBottom: '1px solid #F0F4F8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#0A1628' }}>Recent Appointments</h2>
              <p style={{ fontSize: '12px', color: '#9AAFC2', marginTop: '2px' }}>
                {scheduledAppts.length} scheduled · {completedAppts.length} completed today
              </p>
            </div>
            <Link
              href="/appointments"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: '#1E88E5',
                textDecoration: 'none',
              }}
            >
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#9AAFC2', fontSize: '13px' }}>
              Loading appointments…
            </div>
          ) : appointments.length === 0 ? (
            <div style={{ padding: '40px 24px', textAlign: 'center' }}>
              <Calendar size={32} color="#C5D1DE" />
              <p style={{ marginTop: '10px', color: '#9AAFC2', fontSize: '13.5px' }}>No appointments today</p>
            </div>
          ) : (
            <div>
              {appointments.map((appt, idx) => (
                <div
                  key={appt.id}
                  style={{
                    padding: '14px 20px',
                    borderBottom: idx < appointments.length - 1 ? '1px solid #F8FAFD' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                  }}
                >
                  <div
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '10px',
                      background: appt.status === 'completed' ? 'rgba(0,191,165,0.1)' : appt.status === 'cancelled' ? 'rgba(158,158,158,0.1)' : 'rgba(30,136,229,0.1)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {appt.status === 'completed' ? (
                      <CheckCircle2 size={16} color="#00BFA5" />
                    ) : appt.status === 'cancelled' ? (
                      <AlertCircle size={16} color="#9E9E9E" />
                    ) : (
                      <Clock size={16} color="#1E88E5" />
                    )}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#0A1628', marginBottom: '2px' }}>
                      {appt.patientName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#9AAFC2' }}>
                      {appt.doctorName} · {appt.reason}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: '12px', fontWeight: 600, color: '#4A6FA0', marginBottom: '3px' }}>
                      {formatDate(appt.scheduledAt)}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#9AAFC2' }}>{formatTime(appt.scheduledAt)}</div>
                  </div>
                  <StatusBadge status={appt.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bed occupancy */}
        <div>
          <BedOccupancyBar
            available={stats?.availableBeds ?? 24}
            occupied={stats?.occupiedBeds ?? 41}
          />

          {/* Quick actions */}
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #E8EDF2',
              padding: '18px 20px',
              marginTop: '16px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            }}
          >
            <div style={{ fontSize: '13px', fontWeight: 600, color: '#7A8EA8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '14px' }}>
              Quick Actions
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                { href: '/patients/new', label: 'Register New Patient', color: '#1E88E5' },
                { href: '/appointments/new', label: 'Book Appointment', color: '#00BFA5' },
                { href: '/wards', label: 'Manage Wards & Beds', color: '#FFA726' },
                { href: '/billing', label: 'View Outstanding Bills', color: '#EF5350' },
              ].map(({ href, label, color }) => (
                <Link
                  key={href}
                  href={href}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#F8FAFD',
                    border: '1px solid #EEF2F7',
                    textDecoration: 'none',
                    transition: 'all 0.15s ease',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: '#1A2E4A',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = color;
                    (e.currentTarget as HTMLAnchorElement).style.background = `${color}08`;
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = '#EEF2F7';
                    (e.currentTarget as HTMLAnchorElement).style.background = '#F8FAFD';
                  }}
                >
                  <span>{label}</span>
                  <ArrowRight size={13} color={color} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
