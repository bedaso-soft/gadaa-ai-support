export function LeadStatusBadge({ status }) {
  const styles = {
    new: "bg-[#D97706]/12 text-[#B45309] border-[#D97706]/25",
    contacted: "bg-[#16A34A]/12 text-[#15803D] border-[#16A34A]/25",
    closed: "bg-[#64748B]/12 text-[#475569] border-[#64748B]/25",
  };
  const labels = {
    new: "New",
    contacted: "Contacted",
    closed: "Closed",
  };
  const dots = {
    new: "bg-[#D97706]",
    contacted: "bg-[#16A34A]",
    closed: "bg-[#64748B]",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${
        styles[status] || styles.closed
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status] || dots.closed}`} />
      {labels[status] || status}
    </span>
  );
}

export function HealthBadge({ status }) {
  const map = {
    healthy: {
      label: "Healthy",
      cls: "bg-[#16A34A]/12 text-[#15803D] border-[#16A34A]/25",
      dot: "bg-[#16A34A]",
    },
    warning: {
      label: "Warning",
      cls: "bg-[#D97706]/12 text-[#B45309] border-[#D97706]/25",
      dot: "bg-[#D97706]",
    },
    error: {
      label: "Error",
      cls: "bg-[#DC2626]/12 text-[#B91C1C] border-[#DC2626]/25",
      dot: "bg-[#DC2626]",
    },
    unknown: {
      label: "Unknown",
      cls: "bg-[#64748B]/12 text-[#475569] border-[#64748B]/25",
      dot: "bg-[#64748B]",
    },
  };

  const meta = map[status] || map.unknown;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${meta.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function RoleBadge({ role }) {
  const map = {
    owner: {
      label: "Owner",
      cls: "bg-[#7C3AED]/12 text-[#6D28D9] border-[#7C3AED]/25",
    },
    admin: {
      label: "Admin",
      cls: "bg-[#12366B]/10 text-[#12366B] border-[#12366B]/25",
    },
    support: {
      label: "Support Staff",
      cls: "bg-[#64748B]/12 text-[#475569] border-[#64748B]/25",
    },
  };
  const meta = map[role] || map.support;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}

export function AdminStatusBadge({ status }) {
  const map = {
    active: {
      label: "Active",
      cls: "bg-[#16A34A]/12 text-[#15803D] border-[#16A34A]/25",
    },
    invited: {
      label: "Invited",
      cls: "bg-[#D97706]/12 text-[#B45309] border-[#D97706]/25",
    },
    inactive: {
      label: "Inactive",
      cls: "bg-[#64748B]/12 text-[#475569] border-[#64748B]/25",
    },
  };
  const meta = map[status] || map.inactive;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium whitespace-nowrap ${meta.cls}`}
    >
      {meta.label}
    </span>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded border border-[#1769F5]/25 bg-[#1769F5]/8 px-1.5 py-0.5 text-[10px] font-medium text-[#1769F5]">
      Demo
    </span>
  );
}
