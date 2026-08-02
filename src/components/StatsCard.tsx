import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatsCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: { value: number; label: string };
  accentColor?: string;
}

export default function StatsCard({
  label,
  value,
  icon: Icon,
  iconColor = '#1E88E5',
  iconBg = 'rgba(30, 136, 229, 0.1)',
  trend,
  accentColor = '#1E88E5',
}: StatsCardProps) {
  const isPositive = trend ? trend.value >= 0 : null;

  return (
    <div
      style={{
        background: '#FFFFFF',
        borderRadius: '12px',
        padding: '20px 22px',
        border: '1px solid #E8EDF2',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Accent line top */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: accentColor,
          borderRadius: '12px 12px 0 0',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#7A8EA8',
              marginBottom: '6px',
            }}
          >
            {label}
          </div>
          <div
            style={{
              fontSize: '30px',
              fontWeight: 700,
              color: '#0A1628',
              letterSpacing: '-1px',
              lineHeight: 1,
            }}
          >
            {typeof value === 'number' ? value.toLocaleString() : value}
          </div>
        </div>
        <div
          style={{
            width: '44px',
            height: '44px',
            borderRadius: '10px',
            background: iconBg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <Icon size={20} color={iconColor} strokeWidth={2} />
        </div>
      </div>

      {trend && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {isPositive ? (
            <TrendingUp size={13} color="#00BFA5" />
          ) : (
            <TrendingDown size={13} color="#EF5350" />
          )}
          <span
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: isPositive ? '#00BFA5' : '#EF5350',
            }}
          >
            {isPositive ? '+' : ''}{trend.value}%
          </span>
          <span style={{ fontSize: '12px', color: '#9AAFC2' }}>{trend.label}</span>
        </div>
      )}
    </div>
  );
}
