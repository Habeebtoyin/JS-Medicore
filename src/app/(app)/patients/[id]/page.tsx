'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ChevronLeft, Phone, Mail, MapPin, Droplets, User, Calendar, Clock } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { getPatient, getAppointments, getBills, Patient, Appointment, Bill } from '@/lib/api';

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '8px',
          background: 'rgba(30,136,229,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          marginTop: '2px',
        }}
      >
        <Icon size={15} color="#1E88E5" />
      </div>
      <div>
        <div style={{ fontSize: '11px', color: '#9AAFC2', fontWeight: 500, marginBottom: '2px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{label}</div>
        <div style={{ fontSize: '13.5px', color: '#0A1628', fontWeight: 500 }}>{value || '—'}</div>
      </div>
    </div>
  );
}

function calcAge(dob: string): number {
  return Math.floor((Date.now() - new Date(dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
}

export default function PatientDetailPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [patient, setPatient] = useState<Patient | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'appointments' | 'billing'>('overview');

  useEffect(() => {
    Promise.all([getPatient(id), getAppointments(), getBills()]).then(([p, appts, b]) => {
      setPatient(p);
      setAppointments(appts.filter((a) => a.patientId === id));
      setBills(b.filter((bill) => bill.patientId === id));
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: '40px 32px', color: '#9AAFC2', fontSize: '14px' }}>
        Loading patient record…
      </div>
    );
  }

  if (!patient) {
    return (
      <div style={{ padding: '40px 32px', textAlign: 'center' }}>
        <div style={{ fontSize: '24px', marginBottom: '12px' }}>🔍</div>
        <div style={{ fontSize: '16px', fontWeight: 600, color: '#0A1628' }}>Patient not found</div>
        <button onClick={() => router.push('/patients')} style={{ marginTop: '16px', padding: '8px 16px', background: '#1E88E5', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
          Back to Patients
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            onClick={() => router.back()}
            style={{
              display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px',
              background: '#FFFFFF', border: '1px solid #E8EDF2', borderRadius: '8px',
              fontSize: '12.5px', fontWeight: 500, color: '#4A6FA0', cursor: 'pointer',
            }}
          >
            <ChevronLeft size={14} /> Back
          </button>
          <div
            style={{
              width: '48px', height: '48px', borderRadius: '12px',
              background: `hsl(${id.charCodeAt(1) * 30 % 360}, 50%, 88%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '16px', fontWeight: 700,
              color: `hsl(${id.charCodeAt(1) * 30 % 360}, 50%, 35%)`,
            }}
          >
            {patient.firstName[0]}{patient.lastName[0]}
          </div>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.3px' }}>
              {patient.firstName} {patient.lastName}
            </h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
              <span style={{ fontSize: '13px', color: '#9AAFC2' }}>
                {calcAge(patient.dateOfBirth)} yrs · {patient.gender} · {patient.bloodType ?? 'Blood type unknown'}
              </span>
              <StatusBadge status={patient.status} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: '#FFFFFF', padding: '4px', borderRadius: '10px', border: '1px solid #E8EDF2', width: 'fit-content' }}>
        {(['overview', 'appointments', 'billing'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '8px 18px', borderRadius: '7px', border: 'none', cursor: 'pointer',
              fontSize: '13px', fontWeight: tab === t ? 600 : 500,
              background: tab === t ? '#1E88E5' : 'transparent',
              color: tab === t ? '#FFFFFF' : '#7A8EA8',
              textTransform: 'capitalize',
            }}
          >
            {t}
            {t === 'appointments' && appointments.length > 0 && (
              <span style={{ marginLeft: '6px', fontSize: '11px', fontWeight: 600, padding: '1px 6px', borderRadius: '999px', background: tab === t ? 'rgba(255,255,255,0.25)' : 'rgba(30,136,229,0.1)', color: tab === t ? '#fff' : '#1E88E5' }}>
                {appointments.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '22px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px' }}>Personal Info</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <InfoRow icon={User} label="Full Name" value={`${patient.firstName} ${patient.lastName}`} />
              <InfoRow icon={Calendar} label="Date of Birth" value={`${new Date(patient.dateOfBirth).toLocaleDateString()} (${calcAge(patient.dateOfBirth)} years)`} />
              <InfoRow icon={Droplets} label="Blood Type" value={patient.bloodType ?? 'Not recorded'} />
            </div>
          </div>
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '22px' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px' }}>Contact Info</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <InfoRow icon={Phone} label="Phone" value={patient.phone} />
              <InfoRow icon={Mail} label="Email" value={patient.email ?? 'Not provided'} />
              <InfoRow icon={MapPin} label="Address" value={patient.address ?? 'Not provided'} />
            </div>
          </div>
          <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '22px', gridColumn: '1/-1' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px' }}>Registration Details</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              <div style={{ padding: '14px 16px', background: '#F8FAFD', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9AAFC2', marginBottom: '4px' }}>Patient ID</div>
                <div style={{ fontWeight: 700, fontSize: '13px', color: '#0A1628', fontFamily: 'monospace' }}>{patient.id}</div>
              </div>
              <div style={{ padding: '14px 16px', background: '#F8FAFD', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9AAFC2', marginBottom: '4px' }}>Registered</div>
                <div style={{ fontWeight: 600, fontSize: '13px', color: '#0A1628' }}>
                  {new Date(patient.registeredAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
              <div style={{ padding: '14px 16px', background: '#F8FAFD', borderRadius: '8px' }}>
                <div style={{ fontSize: '11px', color: '#9AAFC2', marginBottom: '4px' }}>Current Status</div>
                <StatusBadge status={patient.status} />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'appointments' && (
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', overflow: 'hidden' }}>
          {appointments.length === 0 ? (
            <div style={{ padding: '40px 24px', textAlign: 'center', color: '#9AAFC2' }}>
              <Calendar size={32} color="#C5D1DE" style={{ marginBottom: '10px' }} />
              <p style={{ fontSize: '14px' }}>No appointments on record</p>
            </div>
          ) : (
            appointments.map((appt, idx) => (
              <div
                key={appt.id}
                style={{
                  padding: '16px 20px',
                  borderBottom: idx < appointments.length - 1 ? '1px solid #F0F4F8' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: 'rgba(30,136,229,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Clock size={16} color="#1E88E5" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '14px', color: '#0A1628' }}>{appt.reason}</div>
                  <div style={{ fontSize: '12.5px', color: '#9AAFC2', marginTop: '2px' }}>{appt.doctorName} · {new Date(appt.scheduledAt).toLocaleString()}</div>
                  {appt.notes && <div style={{ fontSize: '12px', color: '#7A8EA8', marginTop: '4px', fontStyle: 'italic' }}>{appt.notes}</div>}
                </div>
                <StatusBadge status={appt.status} />
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'billing' && (
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', overflow: 'hidden' }}>
          {bills.length === 0 ? (
            <div style={{ padding: '40px 24px', textAlign: 'center', color: '#9AAFC2' }}>
              <p style={{ fontSize: '14px' }}>No bills on record</p>
            </div>
          ) : (
            bills.map((bill, idx) => (
              <div
                key={bill.id}
                style={{
                  padding: '16px 20px',
                  borderBottom: idx < bills.length - 1 ? '1px solid #F0F4F8' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '16px', color: '#0A1628' }}>${bill.totalAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                    <div style={{ fontSize: '12px', color: '#9AAFC2', marginTop: '2px' }}>{new Date(bill.createdAt).toLocaleDateString()}</div>
                  </div>
                  <StatusBadge status={bill.status} />
                </div>
                {bill.items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: i < bill.items.length - 1 ? '1px dashed #F0F4F8' : 'none', fontSize: '13px', color: '#7A8EA8' }}>
                    <span>{item.description}</span>
                    <span style={{ fontWeight: 500, color: '#1A2E4A' }}>${item.amount.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
