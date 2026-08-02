'use client';

import { useEffect, useState } from 'react';
import { Search, Phone, Mail, Stethoscope, UserPlus } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { getDoctors, Doctor } from '@/lib/api';

const specializationColors: Record<string, { bg: string; color: string }> = {
  Cardiology: { bg: 'rgba(239,83,80,0.1)', color: '#C62828' },
  Neurology: { bg: 'rgba(30,136,229,0.1)', color: '#1565C0' },
  Pediatrics: { bg: 'rgba(255,167,38,0.1)', color: '#E65100' },
  'General Surgery': { bg: 'rgba(0,150,136,0.1)', color: '#00695C' },
  Orthopedics: { bg: 'rgba(63,81,181,0.1)', color: '#283593' },
  Obstetrics: { bg: 'rgba(156,39,176,0.1)', color: '#7B1FA2' },
  Oncology: { bg: 'rgba(239,83,80,0.15)', color: '#B71C1C' },
  Radiology: { bg: 'rgba(0,191,165,0.1)', color: '#00695C' },
  Dermatology: { bg: 'rgba(255,167,38,0.08)', color: '#BF360C' },
};

function SpecialtyBadge({ specialty }: { specialty: string }) {
  const style = specializationColors[specialty] ?? { bg: 'rgba(30,136,229,0.08)', color: '#1565C0' };
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '4px 10px',
        borderRadius: '6px',
        background: style.bg,
        color: style.color,
        fontSize: '12px',
        fontWeight: 600,
      }}
    >
      {specialty}
    </span>
  );
}

function DoctorCard({ doctor }: { doctor: Doctor }) {
  const initials = `${doctor.firstName.replace('Dr. ', '')[0]}${doctor.lastName[0]}`;
  const hue = doctor.id.charCodeAt(1) * 47 % 360;

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: '12px',
        border: '1px solid #E8EDF2',
        padding: '20px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Avatar row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              background: `hsl(${hue}, 45%, 88%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '15px',
              fontWeight: 700,
              color: `hsl(${hue}, 45%, 30%)`,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>
          <div>
            <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#0A1628' }}>
              {doctor.firstName} {doctor.lastName}
            </div>
            <div style={{ marginTop: '4px' }}>
              <SpecialtyBadge specialty={doctor.specialization} />
            </div>
          </div>
        </div>
        <StatusBadge status={doctor.status} />
      </div>

      {/* Divider */}
      <div style={{ height: '1px', background: '#F0F4F8' }} />

      {/* Contact */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Phone size={13} color="#9AAFC2" />
          <span style={{ fontSize: '12.5px', color: '#4A6FA0' }}>{doctor.phone}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Mail size={13} color="#9AAFC2" />
          <span style={{ fontSize: '12.5px', color: '#4A6FA0' }}>{doctor.email}</span>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px', borderTop: '1px solid #F0F4F8' }}>
        <span style={{ fontSize: '11.5px', color: '#9AAFC2' }}>
          Joined {new Date(doctor.joinedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
        </span>
        <span style={{ fontSize: '11.5px', fontFamily: 'monospace', color: '#C5D1DE' }}>#{doctor.id}</span>
      </div>
    </div>
  );
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filtered, setFiltered] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    getDoctors().then((d) => {
      setDoctors(d);
      setFiltered(d);
      setLoading(false);
    });
  }, []);

  const specializations = ['all', ...Array.from(new Set(doctors.map((d) => d.specialization)))];

  useEffect(() => {
    let result = doctors;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (d) =>
          `${d.firstName} ${d.lastName}`.toLowerCase().includes(q) ||
          d.specialization.toLowerCase().includes(q),
      );
    }
    if (specFilter !== 'all') result = result.filter((d) => d.specialization === specFilter);
    if (statusFilter !== 'all') result = result.filter((d) => d.status === statusFilter);
    setFiltered(result);
  }, [search, specFilter, statusFilter, doctors]);

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1400px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.4px' }}>Doctors</h1>
          <p style={{ fontSize: '13.5px', color: '#7A8EA8', marginTop: '3px' }}>
            {loading ? 'Loading…' : `${filtered.length} of ${doctors.length} medical staff`}
          </p>
        </div>
        <button
          style={{
            display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 18px',
            background: '#1E88E5', color: '#FFFFFF', border: 'none', borderRadius: '8px',
            fontSize: '13.5px', fontWeight: 600, cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(30,136,229,0.3)',
          }}
        >
          <UserPlus size={15} /> Add Doctor
        </button>
      </div>

      {/* Search & filters */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '360px' }}>
          <Search size={15} color="#9AAFC2" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors…"
            style={{ width: '100%', padding: '9px 12px 9px 36px', border: '1px solid #E8EDF2', borderRadius: '8px', fontSize: '13.5px', color: '#0A1628', background: '#FFFFFF', outline: 'none' }}
          />
        </div>
        <select
          value={specFilter}
          onChange={(e) => setSpecFilter(e.target.value)}
          style={{ padding: '9px 12px', border: '1px solid #E8EDF2', borderRadius: '8px', fontSize: '13px', color: '#4A6FA0', background: '#FFFFFF', outline: 'none', cursor: 'pointer' }}
        >
          {specializations.map((s) => (
            <option key={s} value={s}>{s === 'all' ? 'All Specialties' : s}</option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: '6px' }}>
          {['all', 'active', 'on_leave'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              style={{
                padding: '7px 14px', borderRadius: '6px', border: '1px solid',
                borderColor: statusFilter === s ? '#1E88E5' : '#E8EDF2',
                background: statusFilter === s ? 'rgba(30,136,229,0.08)' : '#FFFFFF',
                color: statusFilter === s ? '#1E88E5' : '#7A8EA8',
                fontSize: '12.5px', fontWeight: 500, cursor: 'pointer',
              }}
            >
              {s === 'all' ? 'All' : s === 'on_leave' ? 'On Leave' : 'Active'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '20px', height: '180px' }}>
              <div style={{ height: '14px', background: '#F0F4F8', borderRadius: '4px', width: '60%', marginBottom: '8px', animation: 'pulse 1.5s infinite' }} />
              <div style={{ height: '12px', background: '#F0F4F8', borderRadius: '4px', width: '40%', animation: 'pulse 1.5s infinite' }} />
            </div>
          ))}
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2' }}>
          <Stethoscope size={32} color="#C5D1DE" style={{ marginBottom: '12px' }} />
          <div style={{ fontSize: '15px', fontWeight: 600, color: '#0A1628', marginBottom: '6px' }}>No doctors found</div>
          <div style={{ fontSize: '13px', color: '#9AAFC2' }}>Try adjusting your filters</div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filtered.map((doc) => <DoctorCard key={doc.id} doctor={doc} />)}
        </div>
      )}
    </div>
  );
}
