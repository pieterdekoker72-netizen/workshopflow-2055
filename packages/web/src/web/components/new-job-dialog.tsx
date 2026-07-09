import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import { api } from "../lib/api";
import { PRIORITY_META } from "../lib/job-meta";

export function NewJobDialog({
  workers,
  onClose,
}: {
  workers: { id: number; name: string; role: string }[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    jobCode: "",
    title: "",
    description: "",
    material: "",
    resourcesNeeded: "",
    assignedWorkerId: "",
    priority: "normal",
    deadline: "",
    etaHours: 8,
  });

  const createJob = useMutation({
    mutationFn: async () =>
      (
        await api.jobs.$post({
          json: {
            jobCode: form.jobCode,
            title: form.title,
            description: form.description,
            material: form.material,
            resourcesNeeded: form.resourcesNeeded,
            assignedWorkerId: form.assignedWorkerId ? Number(form.assignedWorkerId) : null,
            priority: form.priority,
            deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
            etaHours: form.etaHours,
          },
        })
      ).json(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      onClose();
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-lg border border-[#2C3036] bg-[#1a1c20] p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#F2F1EE]">New Job</h2>
          <button onClick={onClose} className="text-[#9A9FA6] hover:text-white">
            <X className="size-5" />
          </button>
        </div>

        <form
          className="mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            createJob.mutate();
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <input
              required
              placeholder="Job Code (e.g. FAB-1008)"
              value={form.jobCode}
              onChange={(e) => setForm({ ...form, jobCode: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            >
              {Object.entries(PRIORITY_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label} priority
                </option>
              ))}
            </select>
          </div>
          <input
            required
            placeholder="Job title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            rows={2}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Material"
              value={form.material}
              onChange={(e) => setForm({ ...form, material: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
            <input
              placeholder="Resources needed"
              value={form.resourcesNeeded}
              onChange={(e) => setForm({ ...form, resourcesNeeded: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <select
              value={form.assignedWorkerId}
              onChange={(e) => setForm({ ...form, assignedWorkerId: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            >
              <option value="">Unassigned</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <input
              type="datetime-local"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
            <input
              type="number"
              min={0}
              placeholder="ETA hours"
              value={form.etaHours}
              onChange={(e) => setForm({ ...form, etaHours: Number(e.target.value) })}
              className="rounded-md border border-[#2C3036] bg-[#14161A] p-2 text-sm text-[#F2F1EE]"
            />
          </div>

          <button
            type="submit"
            disabled={createJob.isPending}
            className="mt-2 w-full rounded-md bg-[#F5A623] py-2.5 text-sm font-bold text-[#14161A] hover:bg-[#F5A623]/90 disabled:opacity-50"
          >
            {createJob.isPending ? "Creating..." : "Create Job"}
          </button>
        </form>
      </div>
    </div>
  );
}
