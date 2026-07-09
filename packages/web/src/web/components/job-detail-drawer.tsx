import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { X, Trash2, Image as ImageIcon } from "lucide-react";
import { api } from "../lib/api";
import { StatusBadge } from "./status-badge";
import { STATUS_ORDER, STATUS_META, PRIORITY_META } from "../lib/job-meta";
import type { JobWithWorker } from "./job-card";

export function JobDetailDrawer({
  job,
  workers,
  onClose,
}: {
  job: JobWithWorker;
  workers: { id: number; name: string; role: string; avatarColor: string }[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [priority, setPriority] = useState(job.priority);
  const [assignedWorkerId, setAssignedWorkerId] = useState(job.worker?.id ?? "");
  const [deadline, setDeadline] = useState(job.deadline ? new Date(job.deadline).toISOString().slice(0, 16) : "");
  const [etaHours, setEtaHours] = useState(job.etaHours);

  useEffect(() => {
    setPriority(job.priority);
    setAssignedWorkerId(job.worker?.id ?? "");
    setDeadline(job.deadline ? new Date(job.deadline).toISOString().slice(0, 16) : "");
    setEtaHours(job.etaHours);
  }, [job.id]);

  const updates = useQuery({
    queryKey: ["job-updates", job.id],
    queryFn: async () => (await api.jobs[":id"].updates.$get({ param: { id: String(job.id) } })).json(),
  });

  const patchJob = useMutation({
    mutationFn: async (body: Record<string, unknown>) =>
      (await api.jobs[":id"].$patch({ param: { id: String(job.id) }, json: body })).json(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] }),
  });

  const deleteJob = useMutation({
    mutationFn: async () => (await api.jobs[":id"].$delete({ param: { id: String(job.id) } })).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <div
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-[#2C3036] bg-[#1a1c20] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="rounded bg-black/30 px-1.5 py-0.5 font-mono text-xs font-bold text-[#F5A623]">
              {job.jobCode}
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-[#F2F1EE]">{job.title}</h2>
          </div>
          <button onClick={onClose} className="text-[#9A9FA6] hover:text-white">
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-2">
          <StatusBadge status={job.status} />
        </div>

        <p className="mt-3 text-sm text-[#9A9FA6]">{job.description}</p>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-md border border-[#2C3036] p-2">
            <p className="text-[#9A9FA6]">Material</p>
            <p className="mt-0.5 font-medium text-[#F2F1EE]">{job.material || "—"}</p>
          </div>
          <div className="rounded-md border border-[#2C3036] p-2">
            <p className="text-[#9A9FA6]">Resources Needed</p>
            <p className="mt-0.5 font-medium text-[#F2F1EE]">{job.resourcesNeeded || "—"}</p>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          <label className="block text-xs font-semibold text-[#9A9FA6]">
            Priority
            <select
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                patchJob.mutate({ priority: e.target.value });
              }}
              className="mt-1 w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            >
              {Object.entries(PRIORITY_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#9A9FA6]">
            Assigned Worker
            <select
              value={assignedWorkerId}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : "";
                setAssignedWorkerId(val);
                patchJob.mutate({ assignedWorkerId: val || null });
              }}
              className="mt-1 w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            >
              <option value="">Unassigned</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} — {w.role}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-[#9A9FA6]">
            Deadline
            <input
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              onBlur={() => patchJob.mutate({ deadline: deadline ? new Date(deadline).toISOString() : null })}
              className="mt-1 w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
          </label>

          <label className="block text-xs font-semibold text-[#9A9FA6]">
            ETA (hours from creation)
            <input
              type="number"
              min={0}
              value={etaHours}
              onChange={(e) => setEtaHours(Number(e.target.value))}
              onBlur={() => patchJob.mutate({ etaHours })}
              className="mt-1 w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
          </label>

          <label className="block text-xs font-semibold text-[#9A9FA6]">
            Status (manager override)
            <select
              value={job.status}
              onChange={(e) => patchJob.mutate({ status: e.target.value })}
              className="mt-1 w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-6">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-[#9A9FA6]">Progress History</h3>
          {updates.isLoading && <p className="text-xs text-[#9A9FA6]">Loading...</p>}
          <div className="space-y-2">
            {updates.data?.updates?.map((u: any) => (
              <div key={u.id} className="rounded-md border border-[#2C3036] p-2.5">
                <div className="flex items-center justify-between">
                  <StatusBadge status={u.status} size="sm" />
                  <span className="text-[10px] text-[#9A9FA6]">{new Date(u.createdAt).toLocaleString()}</span>
                </div>
                {u.note && <p className="mt-1.5 text-xs text-[#F2F1EE]">{u.note}</p>}
                {u.photoUrl ? (
                  <a href={u.photoUrl} target="_blank" rel="noreferrer">
                    <img src={u.photoUrl} className="mt-2 h-32 w-full rounded-md object-cover" />
                  </a>
                ) : (
                  <div className="mt-2 flex h-16 w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-[#2C3036] text-[10px] text-[#9A9FA6]">
                    <ImageIcon className="size-3.5" /> No photo attached
                  </div>
                )}
              </div>
            ))}
            {updates.data?.updates?.length === 0 && (
              <p className="text-xs text-[#9A9FA6]">No progress updates yet.</p>
            )}
          </div>
        </div>

        <button
          onClick={() => confirm("Delete this job?") && deleteJob.mutate()}
          className="mt-6 flex items-center justify-center gap-1.5 rounded-md border border-red-500/40 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10"
        >
          <Trash2 className="size-3.5" /> Delete Job
        </button>
      </div>
    </div>
  );
}
