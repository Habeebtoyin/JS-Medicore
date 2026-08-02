type StatusType =
  | 'admitted'
  | 'outpatient'
  | 'discharged'
  | 'active'
  | 'on_leave'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'pending'
  | 'paid'
  | 'overdue'
  | 'general'
  | 'icu'
  | 'pediatric'
  | 'maternity'
  | 'surgical'
  | string;

const statusConfig: Record<string, { bg: string; color: string; dot: string; label: string }> = {
  admitted: { bg: 'rgba(239, 83, 80, 0.1)', color: '#D32F2F', dot: '#EF5350', label: 'Admitted' },
  outpatient: { bg: 'rgba(30, 136, 229, 0.1)', color: '#1565C0', dot: '#1E88E5', label: 'Outpatient' },
  discharged: { bg: 'rgba(0, 191, 165, 0.1)', color: '#00897B', dot: '#00BFA5', label: 'Discharged' },
  active: { bg: 'rgba(0, 191, 165, 0.1)', color: '#00897B', dot: '#00BFA5', label: 'Active' },
  on_leave: { bg: 'rgba(255, 167, 38, 0.1)', color: '#E65100', dot: '#FFA726', label: 'On Leave' },
  scheduled: { bg: 'rgba(30, 136, 229, 0.1)', color: '#1565C0', dot: '#1E88E5', label: 'Scheduled' },
  completed: { bg: 'rgba(0, 191, 165, 0.1)', color: '#00897B', dot: '#00BFA5', label: 'Completed' },
  cancelled: { bg: 'rgba(158, 158, 158, 0.12)', color: '#616161', dot: '#9E9E9E', label: 'Cancelled' },
  pending: { bg: 'rgba(255, 167, 38, 0.1)', color: '#E65100', dot: '#FFA726', label: 'Pending' },
  paid: { bg: 'rgba(0, 191, 165, 0.1)', color: '#00897B', dot: '#00BFA5', label: 'Paid' },
  overdue: { bg: 'rgba(239, 83, 80, 0.1)', color: '#D32F2F', dot: '#EF5350', label: 'Overdue' },
  general: { bg: 'rgba(30, 136, 229, 0.1)', color: '#1565C0', dot: '#1E88E5', label: 'General' },
  icu: { bg: 'rgba(239, 83, 80, 0.1)', color: '#D32F2F', dot: '#EF5350', label: 'ICU' },
  pediatric: { bg: 'rgba(255, 167, 38, 0.1)', color: '#E65100', dot: '#FFA726', label: 'Pediatric' },
  maternity: { bg: 'rgba(156, 39, 176, 0.1)', color: '#7B1FA2', dot: '#AB47BC', label: 'Maternity' },
  surgical: { bg: 'rgba(0, 150, 136, 0.1)', color: '#00695C', dot: '#26A69A', label: 'Surgical' },
};

interface StatusBadgeProps {
  status: StatusType;
  showDot?: boolean;
}

export default function StatusBadge({ status, showDot = true }: StatusBadgeProps) {
  const config = statusConfig[status] ?? {
    bg: 'rgba(158, 158, 158, 0.1)',
    color: '#616161',
    dot: '#9E9E9E',
    label: status.charAt(0).toUpperCase() + status.slice(1),
  };

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: '3px 9px',
        borderRadius: '999px',
        background: config.bg,
        color: config.color,
        fontSize: '11.5px',
        fontWeight: 600,
        letterSpacing: '0.01em',
        whiteSpace: 'nowrap',
      }}
    >
      {showDot && (
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: config.dot,
            flexShrink: 0,
          }}
        />
      )}
      {config.label}
    </span>
  );
}
