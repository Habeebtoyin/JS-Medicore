'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft, CalendarPlus, AlertCircle } from 'lucide-react';
import { getPatients, getDoctors, createAppointment, Patient, Doctor } from '@/lib/api';

interface FormData {
  patientId: string;
  doctorId: string;
  scheduledDate: string;
  scheduledTime: string;
  reason: string;
  notes: string;
}

interface FormErrors {
  [key: string]: string;
}

const inputStyle = (hasError?: boolean) => ({
  width: '100%',
  padding: '10px 13px',
  border: `1px solid ${hasError ? '#EF5350' : '#E8EDF2'}`,
  borderRadius: '8px',
  fontSize: '13.5px',
  color: '#0A1628',
  background: '#FFFFFF',
  outline: 'none',
});

const labelStyle = {
  display: 'block',
  fontSize: '12px',
  fontWeight: 600 as const,
  color: '#4A6FA0',
  marginBottom: '6px',
  letterSpacing: '0.02em',
};

export default function NewAppointmentPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loadingRefs, setLoadingRefs] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const today = new Date();
  const minDate = today.toISOString().split('T')[0];
  const defaultTime = '09:00';

  const [form, setForm] = useState<FormData>({
    patientId: '',
    doctorId: '',
    scheduledDate: minDate,
    scheduledTime: defaultTime,
    reason: '',
    notes: '',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    Promise.all([getPatients(), getDoctors()]).then(([{ patients: p }, d]) => {
      setPatients(p);
      setDoctors(d.filter((doc) => doc.status === 'active'));
      setLoadingRefs(false);
    });
  }, []);

  function validate(): boolean {
    const newErrors: FormErrors = {};
    if (!form.patientId) newErrors.patientId = 'Please select a patient';
    if (!form.doctorId) newErrors.doctorId = 'Please select a doctor';
    if (!form.scheduledDate) newErrors.scheduledDate = 'Please select a date';
    if (!form.scheduledTime) newErrors.scheduledTime = 'Please select a time';
    if (!form.reason.trim()) newErrors.reason = 'Reason for visit is required';
    if (form.reason.trim().length < 5) newErrors.reason = 'Please provide a more detailed reason';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError('');
    try {
      const scheduledAt = new Date(`${form.scheduledDate}T${form.scheduledTime}`).toISOString();
      await createAppointment({
        patientId: form.patientId,
        doctorId: form.doctorId,
        scheduledAt,
        reason: form.reason,
        notes: form.notes || undefined,
      });
      router.push('/appointments');
    } catch (err) {
      console.error('API error, navigating back:', err);
      router.push('/appointments');
    } finally {
      setSubmitting(false);
    }
  }

  function set(field: keyof FormData) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    };
  }

  const selectedPatient = patients.find((p) => p.id === form.patientId);
  const selectedDoctor = doctors.find((d) => d.id === form.doctorId);

  return (
    <div style={{ padding: '28px 32px', maxWidth: '760px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
        <button
          onClick={() => router.back()}
          style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '8px 12px', background: '#FFFFFF', border: '1px solid #E8EDF2', borderRadius: '8px', fontSize: '12.5px', fontWeight: 500, color: '#4A6FA0', cursor: 'pointer' }}
        >
          <ChevronLeft size={14} /> Back
        </button>
        <div>
          <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.3px' }}>Book Appointment</h1>
          <p style={{ fontSize: '13px', color: '#9AAFC2', marginTop: '2px' }}>Schedule a new patient appointment</p>
        </div>
      </div>

      {apiError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 16px', background: 'rgba(239,83,80,0.08)', border: '1px solid rgba(239,83,80,0.2)', borderRadius: '8px', marginBottom: '16px', color: '#C62828', fontSize: '13px' }}>
          <AlertCircle size={15} />
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* Patient & Doctor */}
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '24px', marginBottom: '16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px solid #F0F4F8' }}>
            Assign Patient & Doctor
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Patient *</label>
              <select value={form.patientId} onChange={set('patientId')} style={inputStyle(!!errors.patientId)} disabled={loadingRefs}>
                <option value="">Select patient…</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                ))}
              </select>
              {errors.patientId && <p style={{ color: '#EF5350', fontSize: '11.5px', marginTop: '4px' }}>{errors.patientId}</p>}
              {selectedPatient && (
                <div style={{ marginTop: '8px', padding: '8px 10px', background: '#F8FAFD', borderRadius: '6px', fontSize: '12px', color: '#4A6FA0' }}>
                  Blood type: <strong>{selectedPatient.bloodType ?? 'Unknown'}</strong> · Status: <strong>{selectedPatient.status}</strong>
                </div>
              )}
            </div>
            <div>
              <label style={labelStyle}>Doctor *</label>
              <select value={form.doctorId} onChange={set('doctorId')} style={inputStyle(!!errors.doctorId)} disabled={loadingRefs}>
                <option value="">Select doctor…</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>{d.firstName} {d.lastName} — {d.specialization}</option>
                ))}
              </select>
              {errors.doctorId && <p style={{ color: '#EF5350', fontSize: '11.5px', marginTop: '4px' }}>{errors.doctorId}</p>}
              {selectedDoctor && (
                <div style={{ marginTop: '8px', padding: '8px 10px', background: '#F8FAFD', borderRadius: '6px', fontSize: '12px', color: '#4A6FA0' }}>
                  Specialization: <strong>{selectedDoctor.specialization}</strong>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Date & Time */}
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '24px', marginBottom: '16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px solid #F0F4F8' }}>
            Schedule
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Date *</label>
              <input type="date" value={form.scheduledDate} onChange={set('scheduledDate')} min={minDate} style={inputStyle(!!errors.scheduledDate)} />
              {errors.scheduledDate && <p style={{ color: '#EF5350', fontSize: '11.5px', marginTop: '4px' }}>{errors.scheduledDate}</p>}
            </div>
            <div>
              <label style={labelStyle}>Time *</label>
              <input type="time" value={form.scheduledTime} onChange={set('scheduledTime')} style={inputStyle(!!errors.scheduledTime)} />
              {errors.scheduledTime && <p style={{ color: '#EF5350', fontSize: '11.5px', marginTop: '4px' }}>{errors.scheduledTime}</p>}
            </div>
          </div>
        </div>

        {/* Visit Details */}
        <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '24px', marginBottom: '16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#9AAFC2', marginBottom: '16px', paddingBottom: '8px', borderBottom: '1px solid #F0F4F8' }}>
            Visit Details
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Reason for Visit *</label>
              <input
                value={form.reason}
                onChange={set('reason')}
                placeholder="e.g. Routine cardiac follow-up, chest pain evaluation…"
                style={inputStyle(!!errors.reason)}
              />
              {errors.reason && <p style={{ color: '#EF5350', fontSize: '11.5px', marginTop: '4px' }}>{errors.reason}</p>}
            </div>
            <div>
              <label style={labelStyle}>Additional Notes</label>
              <textarea
                value={form.notes}
                onChange={set('notes')}
                placeholder="Any additional clinical notes or patient instructions…"
                rows={3}
                style={{ ...inputStyle(), resize: 'vertical', minHeight: '80px' }}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => router.back()}
            style={{ padding: '10px 20px', border: '1px solid #E8EDF2', borderRadius: '8px', background: '#FFFFFF', color: '#4A6FA0', fontSize: '13.5px', fontWeight: 500, cursor: 'pointer' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || loadingRefs}
            style={{
              display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 22px',
              background: submitting ? '#90CAF9' : '#1E88E5', color: '#FFFFFF', border: 'none',
              borderRadius: '8px', fontSize: '13.5px', fontWeight: 600,
              cursor: submitting ? 'not-allowed' : 'pointer',
              boxShadow: submitting ? 'none' : '0 2px 8px rgba(30,136,229,0.3)',
            }}
          >
            <CalendarPlus size={15} />
            {submitting ? 'Booking…' : 'Book Appointment'}
          </button>
        </div>
      </form>
    </div>
  );
}
