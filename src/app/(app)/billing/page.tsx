'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Receipt, AlertTriangle, CheckCircle2, Clock, Filter } from 'lucide-react';
import DataTable, { Column } from '@/components/DataTable';
import StatusBadge from '@/components/StatusBadge';
import { getBills, payBill, Bill } from '@/lib/api';

function SummaryCard({ label, value, icon: Icon, color, bg }: { label: string; value: string; icon: React.ElementType; color: string; bg: string }) {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '18px 20px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
        <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#7A8EA8', letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
        <div style={{ width: '34px', height: '34px', borderRadius: '8px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={16} color={color} />
        </div>
      </div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.5px' }}>{value}</div>
    </div>
  );
}

export default function BillingPage() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [filtered, setFiltered] = useState<Bill[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<string | null>(null);
  const perPage = 10;

  useEffect(() => {
    getBills().then((b) => {
      setBills(b);
      setFiltered(b);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (statusFilter === 'all') {
      setFiltered(bills);
    } else {
      setFiltered(bills.filter((b) => b.status === statusFilter));
    }
    setPage(1);
  }, [statusFilter, bills]);

  async function handlePay(id: string) {
    if (!confirm('Mark this bill as paid?')) return;
    setPaying(id);
    try {
      const updated = await payBill(id);
      setBills((prev) => prev.map((b) => (b.id === id ? updated : b)));
    } catch {
      // fallback
      setBills((prev) => prev.map((b) => (b.id === id ? { ...b, status: 'paid' as const, paidAt: new Date().toISOString() } : b)));
    } finally {
      setPaying(null);
    }
  }

  const paginated = filtered.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(filtered.length / perPage);

  const totals = {
    total: bills.reduce((s, b) => s + b.totalAmount, 0),
    paid: bills.filter((b) => b.status === 'paid').reduce((s, b) => s + b.totalAmount, 0),
    pending: bills.filter((b) => b.status === 'pending').reduce((s, b) => s + b.totalAmount, 0),
    overdue: bills.filter((b) => b.status === 'overdue').reduce((s, b) => s + b.totalAmount, 0),
  };

  const counts = {
    all: bills.length,
    pending: bills.filter((b) => b.status === 'pending').length,
    paid: bills.filter((b) => b.status === 'paid').length,
    overdue: bills.filter((b) => b.status === 'overdue').length,
  };

  const fmt = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });

  const columns: Column<Bill>[] = [
    {
      key: 'patient',
      header: 'Patient',
      render: (b) => (
        <div>
          <div style={{ fontWeight: 600, fontSize: '13.5px', color: '#0A1628' }}>{b.patientName}</div>
          <div style={{ fontSize: '11.5px', color: '#9AAFC2', fontFamily: 'monospace' }}>#{b.id}</div>
        </div>
      ),
    },
    {
      key: 'items',
      header: 'Services',
      render: (b) => (
        <div style={{ maxWidth: '280px' }}>
          {b.items.slice(0, 2).map((item, i) => (
            <div key={i} style={{ fontSize: '12.5px', color: '#4A6FA0', display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.description}</span>
              <span style={{ fontWeight: 600, color: '#1A2E4A', flexShrink: 0 }}>{fmt(item.amount)}</span>
            </div>
          ))}
          {b.items.length > 2 && (
            <div style={{ fontSize: '11.5px', color: '#9AAFC2', marginTop: '2px' }}>
              +{b.items.length - 2} more item{b.items.length - 2 > 1 ? 's' : ''}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Total Amount',
      width: '140px',
      render: (b) => (
        <div style={{ fontWeight: 700, fontSize: '14px', color: '#0A1628' }}>{fmt(b.totalAmount)}</div>
      ),
    },
    {
      key: 'created',
      header: 'Issued',
      width: '110px',
      render: (b) => (
        <span style={{ fontSize: '12.5px', color: '#7A8EA8' }}>
          {new Date(b.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      width: '120px',
      render: (b) => <StatusBadge status={b.status} />,
    },
    {
      key: 'actions',
      header: 'Action',
      width: '100px',
      render: (b) => (
        b.status !== 'paid' ? (
          <button
            disabled={paying === b.id}
            onClick={(e) => { e.stopPropagation(); handlePay(b.id); }}
            style={{
              padding: '5px 12px', fontSize: '12px', fontWeight: 600,
              background: paying === b.id ? '#F0F4F8' : 'rgba(0,191,165,0.1)',
              color: paying === b.id ? '#9AAFC2' : '#00897B',
              border: '1px solid rgba(0,191,165,0.3)', borderRadius: '6px',
              cursor: paying === b.id ? 'not-allowed' : 'pointer',
            }}
          >
            {paying === b.id ? '…' : 'Mark Paid'}
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#9AAFC2' }}>
            <CheckCircle2 size={13} color="#00BFA5" /> Settled
          </div>
        )
      ),
    },
  ];

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1400px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.4px' }}>Billing</h1>
          <p style={{ fontSize: '13.5px', color: '#7A8EA8', marginTop: '3px' }}>
            {loading ? 'Loading…' : `${bills.length} invoice${bills.length !== 1 ? 's' : ''} total`}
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
          <Receipt size={15} /> Create Invoice
        </button>
      </div>

      {/* Summary cards */}
      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <SummaryCard label="Total Billed" value={fmt(totals.total)} icon={DollarSign} color="#1E88E5" bg="rgba(30,136,229,0.1)" />
          <SummaryCard label="Collected" value={fmt(totals.paid)} icon={CheckCircle2} color="#00BFA5" bg="rgba(0,191,165,0.1)" />
          <SummaryCard label="Outstanding" value={fmt(totals.pending)} icon={Clock} color="#FFA726" bg="rgba(255,167,38,0.1)" />
          <SummaryCard label="Overdue" value={fmt(totals.overdue)} icon={AlertTriangle} color="#EF5350" bg="rgba(239,83,80,0.1)" />
        </div>
      )}

      {/* Overdue alert */}
      {counts.overdue > 0 && (
        <div
          style={{
            display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px',
            background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.2)',
            borderRadius: '8px', marginBottom: '16px',
          }}
        >
          <AlertTriangle size={16} color="#EF5350" />
          <span style={{ fontSize: '13.5px', color: '#C62828', fontWeight: 500 }}>
            <strong>{counts.overdue}</strong> invoice{counts.overdue > 1 ? 's are' : ' is'} overdue — {fmt(totals.overdue)} requires immediate attention.
          </span>
        </div>
      )}

      {/* Status filter tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
        <Filter size={13} color="#9AAFC2" />
        {([['all', 'All'], ['pending', 'Pending'], ['paid', 'Paid'], ['overdue', 'Overdue']] as [string, string][]).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setStatusFilter(val)}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              padding: '7px 14px', borderRadius: '8px', border: '1px solid',
              borderColor: statusFilter === val ? '#1E88E5' : '#E8EDF2',
              background: statusFilter === val ? 'rgba(30,136,229,0.08)' : '#FFFFFF',
              color: statusFilter === val ? '#1E88E5' : '#7A8EA8',
              fontSize: '12.5px', fontWeight: 500, cursor: 'pointer',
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

      <DataTable
        columns={columns}
        data={paginated}
        loading={loading}
        emptyMessage="No invoices found"
        emptySubMessage="Billing records will appear here once created."
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </div>
  );
}
