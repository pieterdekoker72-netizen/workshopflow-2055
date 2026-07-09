import type { JobWithWorker } from "./job-card";

interface Worker {
  id: number;
  name: string;
  role: string;
  avatarColor: string;
}

export function WorkerRail({ workers, jobs }: { workers: Worker[]; jobs: JobWithWorker[] }) {
  return (
    <div className="rounded-lg border border-[#2C3036] bg-[#1F2226] p-3">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#9A9FA6]">Team ({workers.length})</h3>
      <div className="space-y-2">
        {workers.map((w) => {
          const activeJobs = jobs.filter((j) => j.worker?.id === w.id && j.status !== "completed");
          const flagged = activeJobs.some((j) => j.overdue || j.stuck);
          return (
            <div
              key={w.id}
              className={`flex items-center gap-2 rounded-md border p-2 ${
                flagged ? "border-red-500/40 bg-red-500/5" : "border-[#2C3036]"
              }`}
            >
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#14161A]"
                style={{ backgroundColor: w.avatarColor }}
              >
                {w.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#F2F1EE]">{w.name}</p>
                <p className="truncate text-[11px] text-[#9A9FA6]">{w.role}</p>
              </div>
              <span className="shrink-0 rounded bg-black/30 px-1.5 py-0.5 text-[11px] font-bold text-[#F2F1EE]">
                {activeJobs.length}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
