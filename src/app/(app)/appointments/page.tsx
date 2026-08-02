'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Filter, Calendar } from 'lucide-react';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import { getAppointments, getDoctors, updateAppointment, Appointment, Doctor } from '@/lib/api';

function formatDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return iso;
  }
}

export default function AppointmentsPage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filtered, setFiltered] = useState<Appointment[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [updating, setUpdating] = useState<string | null>(null);
  const perPage = 10;

  useEffect(() => {
    Promise.all([getAppointments(), getDoctors()]).then(([appts, docs]) => {
      setAppointments(appts);
      setFiltered(appts);
      setDoctors(docs);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    let result = appointments;
    if (dateFilter) result = result.filter((a) => a.scheduledAt.startsWith(dateFilter));
    if (statusFilter !== 'all') result = result.filter((a) => a.status === statusFilter);
    if (doctorFilter !== 'all') result = result.filter((a) => a.doctorId === doctorFilter);
    setFiltered(result);
    setPage(1);
  }, [dateFilter, statusFilter, doctorFilter, appointments]);

  async function handleStatusChange(id: string, status: 'scheduled' | 'completed' | 'cancelled') {
    setUpdating(id);
    try {
      const updated = await updateAppointment(id, { status });
      setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    } catch {
      // fallback — update local state
      setAppointments((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    } finally {
      setUpdating(null);
    }
  }

  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  const columns: Column<Appointment>[] = [
    {
      key: 'patient',
      header: 'Patient',
      render: (a) => (
        <div style={{ fontWeight: 600, fontSize: '13.5px', color: '#0A1628' }}>{a.patientName}</div>
      ),
    },
    {
      key: 'doctor',
      header: 'Doctor',
      render: (a) => (
        <div style={{ fontSize: '13px', color: '#4A6FA0' }}>{a.doctorName}</div>
      ),
    },
    {
      key: 'scheduled',
      header: 'Date & Time',
      width: '180px',
      render: (a) => (
        <div style={{ fontSize: '13px', color: '#1A2E4A', fontWeight: 500 }}>{formatDateTime(a.scheduledAt)}</div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (a) => (
        <div>
          <div style={{ fontSize: '13px', color: '#1A2E4A' }}>{a.reason}</div>
          {a.notes && (
            <div style={{ fontSize: '11.5px', color: '#9AAFC2', marginTop: '2px', fontStyle: 'italic' }}>
              {a.notes}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '130px',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      width: '160px',
      render: (a) => (
        <div style={{ display: 'flex', gap: '6px' }}>
          {a.status === 'scheduled' && (
            <>
              <button
                disabled={updating === a.id}
                onClick={(e) => { e.stopPropagation(); handleStatusChange(a.id, 'completed'); }}
                style={{
                  padding: '4px 10px', fontSize: '11.5px', fontWeight: 600,
                  background: 'rgba(0,191,165,0.1)', color: '#00897B',
                  border: '1px solid rgba(0,191,165,0.25)', borderRadius: '6px', cursor: 'pointer',
                }}
              >
                Complete
              </button>
              <button
                disabled={updating === a.id}
                onClick={(e) => { e.stopPropagation(); handleStatusChange(a.id, 'cancelled'); }}
                style={{
                  padding: '4px 10px', fontSize: '11.5px', fontWeight: 600,
                  background: 'rgba(239,83,80,0.08)', color: '#C62828',
                  border: '1px solid rgba(239,83,80,0.2)', borderRadius: '6px', cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </>
          )}
          {a.status !== 'scheduled' && (
            <span style={{ fontSize: '12px', color: '#C5D1DE' }}>—</span>
          )}
        </div>
      ),
    },
  ];

  const counts = {
    all: appointments.length,
    scheduled: appointments.filter((a) => a.status === 'scheduled').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
    cancelled: appointments.filter((a) => a.status === 'cancelled').length,
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1400px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.4px' }}>Appointments</h1>
          <p style={{ fontSize: '13.5px', color: '#7A8EA8', marginTop: '3px' }}>
            {loading ? 'Loading…' : `${filtered.length} appointment${filtered.length !== 1 ? 's' : ''} found`}
          </p>
        </div>
        <button
          onClick={() => router.push('/appointments/new')}
          style={{
            display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 18px',
            background: '#1E88E5', color: '#FFFFFF', border: 'none', borderRadius: '8px',
            fontSize: '13.5px', fontWeight: 600, cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(30,136,229,0.3)',
          }}
        >
          <CalendarPlus size={15} /> Book Appointment
        </button>
      </div>

      {/* Status tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {([['all', 'All'], ['scheduled', 'Scheduled'], ['completed', 'Completed'], ['cancelled', 'Cancelled']] as [string, string][]).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setStatusFilter(val)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 16px', borderRadius: '8px', border: '1px solid',
              borderColor: statusFilter === val ? '#1E88E5' : '#E8EDF2',
              background: statusFilter === val ? 'rgba(30,136,229,0.08)' : '#FFFFFF',
              color: statusFilter === val ? '#1E88E5' : '#7A8EA8',
              fontSize: '13px', fontWeight: 500, cursor: 'pointer',
            }}
          >
            {label}
            <span
              style={{
                fontSize: '11px', fontWeight: 700, padding: '1px 6px', borderRadius: '999px',
                background: statusFilter === val ? '#1E88E5' : '#F0F4F8',
                color: statusFilter === val ? '#fff' : '#9AAFC2',
              }}
            >
              {counts[val as keyof typeof counts]}
            </span>
          </button>
        ))}
      </div>

      {/* Filters row */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Filter size={13} color="#9AAFC2" />
          <span style={{ fontSize: '12px', color: '#9AAFC2' }}>Filters:</span>
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #E8EDF2', borderRadius: '8px', fontSize: '13px', color: '#4A6FA0', background: '#FFFFFF', outline: 'none', cursor: 'pointer' }}
        />
        <select
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          style={{ padding: '8px 12px', border: '1px solid #E8EDF2', borderRadius: '8px', fontSize: '13px', color: '#4A6FA0', background: '#FFFFFF', outline: 'none', cursor: 'pointer' }}
        >
          <option value="all">All Doctors</option>
          {doctors.map((d) => <option key={d.id} value={d.id}>{d.firstName} {d.lastName}</option>)}
        </select>
        {(dateFilter || doctorFilter !== 'all') && (
          <button
            onClick={() => { setDateFilter(''); setDoctorFilter('all'); }}
            style={{ padding: '7px 12px', fontSize: '12.5px', color: '#EF5350', background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.2)', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
          >
            Clear filters
          </button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={paginated}
        loading={loading}
        emptyMessage="No appointments found"
        emptySubMessage="Book an appointment to get started."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
