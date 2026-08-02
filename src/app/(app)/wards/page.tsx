'use client';

import { useEffect, useState } from 'react';
import { Building2, BedDouble, ChevronDown, ChevronRight } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { getWards, getWardBeds, Ward, Bed } from '@/lib/api';

function OccupancyBar({ used, total, color }: { used: number; total: number; color: string }) {
  const [animated, setAnimated] = useState(false);
  const pct = total > 0 ? Math.round((used / total) * 100) : 0;
  useEffect(() => { const t = setTimeout(() => setAnimated(true), 300); return () => clearTimeout(t); }, []);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{ flex: 1, height: '6px', background: '#EEF2F7', borderRadius: '999px', overflow: 'hidden' }}>
        <div style={{ height: '100%', width: animated ? `${pct}%` : '0%', background: color, borderRadius: '999px', transition: 'width 1s cubic-bezier(0.4,0,0.2,1)' }} />
      </div>
      <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#0A1628', minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
    </div>
  );
}

function BedGrid({ beds }: { beds: Bed[] | null }) {
  if (!beds) return (
    <div style={{ padding: '16px', textAlign: 'center', color: '#9AAFC2', fontSize: '13px' }}>Loading beds…</div>
  );
  if (beds.length === 0) return (
    <div style={{ padding: '16px', textAlign: 'center', color: '#9AAFC2', fontSize: '13px' }}>No beds configured</div>
  );
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px', padding: '16px' }}>
      {beds.map((bed) => (
        <div
          key={bed.id}
          title={bed.isOccupied ? `${bed.patientName ?? 'Occupied'}` : 'Available'}
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            border: `1px solid ${bed.isOccupied ? 'rgba(239,83,80,0.25)' : 'rgba(0,191,165,0.25)'}`,
            background: bed.isOccupied ? 'rgba(239,83,80,0.06)' : 'rgba(0,191,165,0.06)',
            cursor: 'default',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0A1628' }}>{bed.bedNumber}</span>
            <div
              style={{
                width: '8px', height: '8px', borderRadius: '50%',
                background: bed.isOccupied ? '#EF5350' : '#00BFA5',
                boxShadow: `0 0 4px ${bed.isOccupied ? 'rgba(239,83,80,0.5)' : 'rgba(0,191,165,0.5)'}`,
              }}
            />
          </div>
          <div style={{ fontSize: '11px', color: bed.isOccupied ? '#C62828' : '#00897B', fontWeight: 600 }}>
            {bed.isOccupied ? 'Occupied' : 'Available'}
          </div>
          {bed.isOccupied && bed.patientName && (
            <div style={{ fontSize: '10.5px', color: '#7A8EA8', marginTop: '3px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {bed.patientName}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const wardTypeColors: Record<string, string> = {
  general: '#1E88E5',
  icu: '#EF5350',
  pediatric: '#FFA726',
  maternity: '#AB47BC',
  surgical: '#26A69A',
};

function WardCard({ ward }: { ward: Ward }) {
  const [expanded, setExpanded] = useState(false);
  const [beds, setBeds] = useState<Bed[] | null>(null);
  const color = wardTypeColors[ward.type] ?? '#1E88E5';
  const occupancy = ward.totalBeds - ward.availableBeds;
  const pct = Math.round((occupancy / ward.totalBeds) * 100);
  const statusColor = pct >= 90 ? '#EF5350' : pct >= 70 ? '#FFA726' : '#00BFA5';

  async function handleExpand() {
    const next = !expanded;
    setExpanded(next);
    if (next && !beds) {
      const b = await getWardBeds(ward.id);
      setBeds(b);
    }
  }

  return (
    <div style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
      {/* Ward header */}
      <div style={{ borderLeft: `4px solid ${color}`, padding: '18px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Building2 size={16} color={color} />
            </div>
            <div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: '#0A1628' }}>{ward.name}</div>
              <StatusBadge status={ward.type} showDot={false} />
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '20px', fontWeight: 700, color: statusColor, letterSpacing: '-0.5px' }}>
              {ward.availableBeds}
              <span style={{ fontSize: '13px', fontWeight: 500, color: '#9AAFC2' }}> / {ward.totalBeds}</span>
            </div>
            <div style={{ fontSize: '11.5px', color: '#9AAFC2' }}>beds available</div>
          </div>
        </div>

        <OccupancyBar used={occupancy} total={ward.totalBeds} color={statusColor} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
          <div style={{ display: 'flex', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#EF5350' }} />
              <span style={{ fontSize: '12px', color: '#7A8EA8' }}>{occupancy} occupied</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: '#00BFA5' }} />
              <span style={{ fontSize: '12px', color: '#7A8EA8' }}>{ward.availableBeds} free</span>
            </div>
          </div>
          <button
            onClick={handleExpand}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: '6px 12px',
              borderRadius: '6px', border: '1px solid #E8EDF2', background: expanded ? '#F0F4F8' : '#FFFFFF',
              fontSize: '12px', fontWeight: 500, color: '#4A6FA0', cursor: 'pointer',
            }}
          >
            <BedDouble size={13} />
            View beds
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid #F0F4F8', background: '#FAFBFD' }}>
          <BedGrid beds={beds} />
        </div>
      )}
    </div>
  );
}

export default function WardsPage() {
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getWards().then((w) => { setWards(w); setLoading(false); });
  }, []);

  const totals = wards.reduce((acc, w) => ({
    total: acc.total + w.totalBeds,
    available: acc.available + w.availableBeds,
    occupied: acc.occupied + (w.totalBeds - w.availableBeds),
  }), { total: 0, available: 0, occupied: 0 });

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.4px' }}>Wards & Beds</h1>
        <p style={{ fontSize: '13.5px', color: '#7A8EA8', marginTop: '3px' }}>
          Real-time bed availability across all hospital wards
        </p>
      </div>

      {/* Summary */}
      {!loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[
            { label: 'Total Beds', value: totals.total, color: '#1E88E5', bg: 'rgba(30,136,229,0.08)' },
            { label: 'Occupied', value: totals.occupied, color: '#EF5350', bg: 'rgba(239,83,80,0.08)' },
            { label: 'Available', value: totals.available, color: '#00BFA5', bg: 'rgba(0,191,165,0.08)' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <BedDouble size={20} color={color} strokeWidth={1.8} />
              </div>
              <div>
                <div style={{ fontSize: '26px', fontWeight: 700, color: '#0A1628', letterSpacing: '-0.5px', lineHeight: 1 }}>{value}</div>
                <div style={{ fontSize: '12px', color: '#9AAFC2', marginTop: '3px' }}>{label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Ward cards */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} style={{ background: '#FFFFFF', borderRadius: '12px', border: '1px solid #E8EDF2', height: '120px' }} />
          ))}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {wards.map((ward) => <WardCard key={ward.id} ward={ward} />)}
        </div>
      )}
    </div>
  );
}
