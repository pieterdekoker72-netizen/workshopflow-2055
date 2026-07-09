export const STATUS_ORDER = [
  "not_started",
  "in_progress",
  "waiting_parts",
  "waiting_approval",
  "quality_check",
  "blocked",
  "completed",
] as const;

export type JobStatus = (typeof STATUS_ORDER)[number];

export const STATUS_META: Record<JobStatus, { label: string; color: string }> = {
  not_started: { label: "Not Started", color: "#5B6068" },
  in_progress: { label: "In Progress", color: "#3B82F6" },
  waiting_parts: { label: "Waiting on Parts", color: "#F5A623" },
  waiting_approval: { label: "Waiting on Approval", color: "#A78BFA" },
  quality_check: { label: "Quality Check", color: "#22C1C3" },
  blocked: { label: "Blocked / Issue", color: "#EF4444" },
  completed: { label: "Completed", color: "#22C55E" },
};

export const PRIORITY_META: Record<string, { label: string; color: string }> = {
  normal: { label: "Normal", color: "#9A9FA6" },
  high: { label: "High", color: "#F5A623" },
  urgent: { label: "Urgent", color: "#EF4444" },
};

export function formatCountdown(date: string | Date | null | undefined) {
  if (!date) return null;
  const target = new Date(date).getTime();
  const diffMs = target - Date.now();
  const overdue = diffMs < 0;
  const abs = Math.abs(diffMs);
  const hours = Math.floor(abs / 3600_000);
  const mins = Math.floor((abs % 3600_000) / 60_000);
  let label: string;
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    label = `${days}d ${remHours}h`;
  } else {
    label = `${hours}h ${mins}m`;
  }
  return { label, overdue };
}

export const COLORS = {
  background: "#14161A",
  surface: "#1F2226",
  border: "#2C3036",
  primary: "#F5A623",
  text: "#F2F1EE",
  textSecondary: "#9A9FA6",
};
