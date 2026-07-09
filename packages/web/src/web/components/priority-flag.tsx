import { Flag } from "lucide-react";
import { PRIORITY_META } from "../lib/job-meta";

export function PriorityFlag({ priority }: { priority: string }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.normal;
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: meta.color }}>
      <Flag className="size-3.5" fill={priority === "normal" ? "none" : meta.color} />
      {meta.label}
    </span>
  );
}
