import { STATUS_META, type JobStatus } from "../lib/job-meta";

export function StatusBadge({ status, size = "md" }: { status: string; size?: "sm" | "md" }) {
  const meta = STATUS_META[status as JobStatus] ?? { label: status, color: "#9A9FA6" };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-semibold ${
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      }`}
      style={{
        backgroundColor: `${meta.color}22`,
        color: meta.color,
        border: `1px solid ${meta.color}55`,
      }}
    >
      <span className="size-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {meta.label}
    </span>
  );
}
