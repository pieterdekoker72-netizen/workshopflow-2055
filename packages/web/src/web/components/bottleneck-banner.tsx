import { AlertTriangle } from "lucide-react";
import type { JobWithWorker } from "./job-card";

export function BottleneckBanner({
  stuckJobs,
  overdueJobs,
  onSelect,
}: {
  stuckJobs: JobWithWorker[];
  overdueJobs: JobWithWorker[];
  onSelect: (job: JobWithWorker) => void;
}) {
  const all = [...overdueJobs, ...stuckJobs.filter((s) => !overdueJobs.some((o) => o.id === s.id))];
  if (all.length === 0) return null;

  return (
    <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3">
      <div className="flex items-center gap-2 text-sm font-bold text-red-400">
        <AlertTriangle className="size-4" />
        {all.length} job{all.length > 1 ? "s" : ""} need attention
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {all.map((job) => (
          <button
            key={job.id}
            onClick={() => onSelect(job)}
            className="rounded-md border border-red-500/40 bg-[#1F2226] px-2.5 py-1.5 text-left text-xs hover:bg-red-500/10"
          >
            <span className="font-mono font-bold text-[#F5A623]">{job.jobCode}</span>{" "}
            <span className="text-[#F2F1EE]">{job.title}</span>
            <span className="ml-1.5 text-red-400">
              {job.overdue ? "· overdue" : "· stuck"}
              {job.worker ? ` · ${job.worker.name}` : ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
