import { Clock } from "lucide-react";
import { formatCountdown } from "../lib/job-meta";

export function CountdownChip({ date, label }: { date: string | Date | null | undefined; label: string }) {
  const countdown = formatCountdown(date);
  if (!countdown) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
        countdown.overdue ? "bg-red-500/15 text-red-400" : "bg-white/5 text-[#9A9FA6]"
      }`}
      title={label}
    >
      <Clock className="size-3" />
      {label}: {countdown.overdue ? `-${countdown.label} overdue` : countdown.label}
    </span>
  );
}
