import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, RefreshCw, HardHat } from "lucide-react";
import { api } from "../lib/api";
import { STATUS_ORDER, STATUS_META } from "../lib/job-meta";
import { JobCard, type JobWithWorker } from "../components/job-card";
import { BottleneckBanner } from "../components/bottleneck-banner";
import { WorkerRail } from "../components/worker-rail";
import { JobDetailDrawer } from "../components/job-detail-drawer";
import { NewJobDialog } from "../components/new-job-dialog";

function Index() {
  const [selectedJob, setSelectedJob] = useState<JobWithWorker | null>(null);
  const [showNewJob, setShowNewJob] = useState(false);

  const jobsQuery = useQuery({
    queryKey: ["jobs"],
    queryFn: async () => (await api.jobs.$get()).json(),
    refetchInterval: 15_000,
  });

  const workersQuery = useQuery({
    queryKey: ["workers"],
    queryFn: async () => (await api.workers.$get()).json(),
  });

  const statsQuery = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => (await api.dashboard.stats.$get()).json(),
    refetchInterval: 15_000,
  });

  const jobs = (jobsQuery.data?.jobs ?? []) as JobWithWorker[];
  const workers = workersQuery.data?.workers ?? [];

  // keep selectedJob in sync with latest data
  const liveSelectedJob = selectedJob ? jobs.find((j) => j.id === selectedJob.id) ?? null : null;

  return (
    <div className="min-h-screen bg-[#14161A] text-[#F2F1EE]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#2C3036] bg-[#14161A]/95 px-5 py-4 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-md bg-[#F5A623] text-[#14161A]">
            <HardHat className="size-5" />
          </span>
          <div>
            <h1 className="text-base font-bold leading-tight">Workshop Flow</h1>
            <p className="text-[11px] text-[#9A9FA6]">Fabrication & Metalwork — Live Floor View</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              jobsQuery.refetch();
              statsQuery.refetch();
            }}
            className="flex size-9 items-center justify-center rounded-md border border-[#2C3036] text-[#9A9FA6] hover:text-white"
            title="Refresh"
          >
            <RefreshCw className={`size-4 ${jobsQuery.isFetching ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setShowNewJob(true)}
            className="flex items-center gap-1.5 rounded-md bg-[#F5A623] px-3 py-2 text-sm font-bold text-[#14161A] hover:bg-[#F5A623]/90"
          >
            <Plus className="size-4" /> New Job
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] p-5">
        <div className="mb-5">
          {statsQuery.data && (
            <BottleneckBanner
              stuckJobs={statsQuery.data.stuckJobs as JobWithWorker[]}
              overdueJobs={statsQuery.data.overdueJobs as JobWithWorker[]}
              onSelect={(job) => {
                const full = jobs.find((j) => j.id === job.id);
                if (full) setSelectedJob(full);
              }}
            />
          )}
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {STATUS_ORDER.map((s) => (
            <div key={s} className="rounded-lg border border-[#2C3036] bg-[#1F2226] p-3">
              <p className="text-[11px] font-semibold" style={{ color: STATUS_META[s].color }}>
                {STATUS_META[s].label}
              </p>
              <p className="mt-1 text-xl font-extrabold">{statsQuery.data?.byStatus?.[s] ?? 0}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_1fr]">
          <div className="order-2 lg:order-1">
            <WorkerRail workers={workers} jobs={jobs} />
          </div>

          <div className="order-1 lg:order-2">
            {jobsQuery.isLoading ? (
              <p className="text-sm text-[#9A9FA6]">Loading jobs...</p>
            ) : (
              <div className="flex gap-4 overflow-x-auto pb-4">
                {STATUS_ORDER.map((status) => {
                  const columnJobs = jobs.filter((j) => j.status === status);
                  return (
                    <div key={status} className="w-72 shrink-0">
                      <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wide" style={{ color: STATUS_META[status].color }}>
                          {STATUS_META[status].label}
                        </h3>
                        <span className="text-xs text-[#9A9FA6]">{columnJobs.length}</span>
                      </div>
                      <div className="space-y-2.5">
                        {columnJobs.map((job) => (
                          <JobCard key={job.id} job={job} onClick={() => setSelectedJob(job)} />
                        ))}
                        {columnJobs.length === 0 && (
                          <div className="rounded-lg border border-dashed border-[#2C3036] p-4 text-center text-xs text-[#5B6068]">
                            No jobs
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {liveSelectedJob && (
        <JobDetailDrawer job={liveSelectedJob} workers={workers} onClose={() => setSelectedJob(null)} />
      )}
      {showNewJob && <NewJobDialog workers={workers} onClose={() => setShowNewJob(false)} />}
    </div>
  );
}

export default Index;
