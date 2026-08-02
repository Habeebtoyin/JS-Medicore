'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, UserPlus, Filter } from 'lucide-react';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import { getPatients, Patient } from '@/lib/api';

function calcAge(dob: string): string {
  try {
    const born = new Date(dob);
    const years = Math.floor((Date.now() - born.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return `${years} yrs`;
  } catch {
    return '—';
  }
}

export default function PatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filtered, setFiltered] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    getPatients().then(({ patients: p }) => {
      setPatients(p);
      setFiltered(p);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    let result = patients;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          (p.email ?? '').toLowerCase().includes(q),
      );
    }
    if (statusFilter !== 'all') {
      result = result.filter((p) => p.status === statusFilter);
    }
    setFiltered(result);
    setPage(1);
  }, [search, statusFilter, patients]);

  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  const columns: Column<Patient>[] = [
    {
      key: 'name',
      header: 'Patient',
      render: (p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: `hsl(${p.id.charCodeAt(1) * 30 % 360}, 50%, 88%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 700,
              color: `hsl(${p.id.charCodeAt(1) * 30 % 360}, 50%, 35%)`,
              flexShrink: 0,
            }}
          >
            {p.firstName[0]}{p.lastName[0]}
          </div>
          <div>
            <div style={{ fontWeight: 600, color: '#0A1628', fontSize: '13.5px' }}>
              {p.firstName} {p.lastName}
            </div>
            <div style={{ fontSize: '12px', color: '#9AAFC2' }}>ID: {p.id}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'age',
      header: 'Age / DOB',
      width: '120px',
      render: (p) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: '13px', color: '#1A2E4A' }}>{calcAge(p.dateOfBirth)}</div>
          <div style={{ fontSize: '11.5px', color: '#9AAFC2' }}>{new Date(p.dateOfBirth).toLocaleDateString()}</div>
        </div>
      ),
    },
    {
      key: 'blood',
      header: 'Blood',
      width: '80px',
      render: (p) => (
        <span
          style={{
            display: 'inline-block',
            padding: '3px 8px',
            borderRadius: '6px',
            background: p.bloodType ? 'rgba(239,83,80,0.08)' : '#F5F7FA',
            color: p.bloodType ? '#C62828' : '#9AAFC2',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          {p.bloodType ?? '—'}
        </span>
      ),
    },
    {
      key: 'contact',
      header: 'Contact',
      render: (p) => (
        <div>
          <div style={{ fontSize: '13px', color: '#1A2E4A' }}>{p.phone}</div>
          {p.email && <div style={{ fontSize: '11.5px', color: '#9AAFC2' }}>{p.email}</div>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '130px',
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'registered',
      header: 'Registered',
      width: '120px',
      render: (p) => (
        <span style={{ fontSize: '12.5px', color: '#7A8EA8' }}>
          {new Date(p.registeredAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1400px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.4px' }}>Patients</h1>
          <p style={{ fontSize: '13.5px', color: '#7A8EA8', marginTop: '3px' }}>
            {loading ? 'Loading…' : `${filtered.length} of ${patients.length} patients`}
          </p>
        </div>
        <button
          onClick={() => router.push('/patients/new')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '7px',
            padding: '10px 18px',
            background: '#1E88E5',
            color: '#FFFFFF',
            border: 'none',
            borderRadius: '8px',
            fontSize: '13.5px',
            fontWeight: 600,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(30,136,229,0.3)',
          }}
        >
          <UserPlus size={15} />
          Register Patient
        </button>
      </div>

      {/* Filters */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '16px',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            position: 'relative',
            flex: 1,
            minWidth: '240px',
            maxWidth: '380px',
          }}
        >
          <Search
            size={15}
            color="#9AAFC2"
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or email…"
            style={{
              width: '100%',
              padding: '9px 12px 9px 36px',
              border: '1px solid #E8EDF2',
              borderRadius: '8px',
              fontSize: '13.5px',
              color: '#0A1628',
              background: '#FFFFFF',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Filter size={14} color="#9AAFC2" />
          {(['all', 'admitted', 'outpatient', 'discharged'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              style={{
                padding: '7px 14px',
                borderRadius: '6px',
                border: '1px solid',
                borderColor: statusFilter === s ? '#1E88E5' : '#E8EDF2',
                background: statusFilter === s ? 'rgba(30,136,229,0.08)' : '#FFFFFF',
                color: statusFilter === s ? '#1E88E5' : '#7A8EA8',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
                textTransform: 'capitalize',
              }}
            >
              {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        data={paginated}
        loading={loading}
        emptyMessage="No patients found"
        emptySubMessage="Try adjusting your search or register a new patient."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        onRowClick={(p) => router.push(`/patients/${p.id}`)}
      />
    </div>
  );
}
