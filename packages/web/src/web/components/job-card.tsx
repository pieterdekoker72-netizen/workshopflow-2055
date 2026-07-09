import { AlertTriangle } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { PriorityFlag } from "./priority-flag";
import { CountdownChip } from "./countdown-chip";

export interface JobWithWorker {
  id: number;
  jobCode: string;
  title: string;
  description: string;
  material: string;
  resourcesNeeded: string;
  status: string;
  priority: string;
  deadline: string | null;
  etaHours: number;
  etaDeadline: string | null;
  createdAt: string;
  overdue: boolean;
  stuck: boolean;
  worker: { id: number; name: string; role: string; avatarColor: string } | null;
}

export function JobCard({ job, onClick }: { job: JobWithWorker; onClick: () => void }) {
  const flagged = job.overdue || job.stuck;
  return (
    <button
      onClick={onClick}
      className={`w-full text-left rounded-lg border bg-[#1F2226] p-3 transition-colors hover:border-[#F5A623]/50 ${
        flagged ? "border-red-500/50" : "border-[#2C3036]"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#F5A623]">
          {job.jobCode}
        </span>
        {flagged && <AlertTriangle className="size-4 shrink-0 text-red-400" />}
      </div>
      <h4 className="mt-1.5 text-sm font-semibold leading-snug text-[#F2F1EE] line-clamp-2">{job.title}</h4>
      <div className="mt-2 flex items-center justify-between">
        <PriorityFlag priority={job.priority} />
        {job.worker && (
          <span
            className="flex size-6 items-center justify-center rounded-full text-[10px] font-bold text-[#14161A]"
            style={{ backgroundColor: job.worker.avatarColor }}
            title={job.worker.name}
          >
            {job.worker.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </span>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {job.deadline && <CountdownChip date={job.deadline} label="Deadline" />}
        {job.etaDeadline && <CountdownChip date={job.etaDeadline} label="ETA" />}
      </div>
    </button>
  );
}
