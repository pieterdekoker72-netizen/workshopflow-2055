import { Hono } from "hono";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { db } from "../database";
import * as schema from "../database/schema";
import { s3 } from "../lib/s3";

const STUCK_STATUSES = ["waiting_parts", "waiting_approval", "blocked"];
const STUCK_THRESHOLD_HOURS = 4;

function isOverdue(job: typeof schema.jobs.$inferSelect) {
  if (job.status === "completed") return false;
  if (job.deadline && new Date(job.deadline).getTime() < Date.now()) return true;
  if (job.etaHours > 0) {
    const etaDeadline = new Date(job.createdAt).getTime() + job.etaHours * 3600_000;
    if (etaDeadline < Date.now()) return true;
  }
  return false;
}

function isStuck(job: typeof schema.jobs.$inferSelect) {
  if (job.status === "completed") return false;
  if (STUCK_STATUSES.includes(job.status)) {
    const hoursSinceUpdate = (Date.now() - new Date(job.lastUpdateAt).getTime()) / 3600_000;
    if (hoursSinceUpdate >= STUCK_THRESHOLD_HOURS) return true;
  }
  return false;
}

async function enrichJob(job: typeof schema.jobs.$inferSelect) {
  const worker = job.assignedWorkerId
    ? (await db.select().from(schema.workers).where(eq(schema.workers.id, job.assignedWorkerId)))[0]
    : null;
  const etaDeadline =
    job.etaHours > 0 ? new Date(new Date(job.createdAt).getTime() + job.etaHours * 3600_000) : null;
  return {
    ...job,
    worker: worker ?? null,
    overdue: isOverdue(job),
    stuck: isStuck(job),
    etaDeadline,
  };
}

const createJobSchema = z.object({
  jobCode: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  material: z.string().optional(),
  resourcesNeeded: z.string().optional(),
  assignedWorkerId: z.number().nullable().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  deadline: z.string().nullable().optional(),
  etaHours: z.number().optional(),
});

const patchJobSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  material: z.string().optional(),
  resourcesNeeded: z.string().optional(),
  assignedWorkerId: z.number().nullable().optional(),
  priority: z.string().optional(),
  deadline: z.string().nullable().optional(),
  etaHours: z.number().optional(),
  status: z.string().optional(),
});

const progressSchema = z.object({
  status: z.string().min(1),
  note: z.string().optional(),
  photoKey: z.string().nullable().optional(),
  workerId: z.number().nullable().optional(),
});

export const jobs = new Hono()
  .get("/", async (c) => {
    const list = await db.select().from(schema.jobs).orderBy(desc(schema.jobs.createdAt));
    const enriched = await Promise.all(list.map(enrichJob));
    return c.json({ jobs: enriched }, 200);
  })
  .get("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const [job] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, id));
    if (!job) return c.json({ error: "not found" }, 404);
    const enriched = await enrichJob(job);
    return c.json({ job: enriched }, 200);
  })
  .post("/", zValidator("json", createJobSchema), async (c) => {
    const body = c.req.valid("json");
    const [job] = await db
      .insert(schema.jobs)
      .values({
        jobCode: body.jobCode,
        title: body.title,
        description: body.description ?? "",
        material: body.material ?? "",
        resourcesNeeded: body.resourcesNeeded ?? "",
        assignedWorkerId: body.assignedWorkerId ?? null,
        status: body.status ?? "not_started",
        priority: body.priority ?? "normal",
        deadline: body.deadline ? new Date(body.deadline) : null,
        etaHours: body.etaHours ?? 0,
      })
      .returning();
    return c.json({ job }, 201);
  })
  .patch("/:id", zValidator("json", patchJobSchema), async (c) => {
    const id = Number(c.req.param("id"));
    const body = c.req.valid("json");
    const updates: Partial<typeof schema.jobs.$inferInsert> = {};
    if (body.title !== undefined) updates.title = body.title;
    if (body.description !== undefined) updates.description = body.description;
    if (body.material !== undefined) updates.material = body.material;
    if (body.resourcesNeeded !== undefined) updates.resourcesNeeded = body.resourcesNeeded;
    if (body.assignedWorkerId !== undefined) updates.assignedWorkerId = body.assignedWorkerId;
    if (body.priority !== undefined) updates.priority = body.priority;
    if (body.deadline !== undefined) updates.deadline = body.deadline ? new Date(body.deadline) : null;
    if (body.etaHours !== undefined) updates.etaHours = body.etaHours;
    if (body.status !== undefined) updates.status = body.status;
    const [job] = await db.update(schema.jobs).set(updates).where(eq(schema.jobs.id, id)).returning();
    return c.json({ job }, 200);
  })
  .delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    await db.delete(schema.progressUpdates).where(eq(schema.progressUpdates.jobId, id));
    await db.delete(schema.jobs).where(eq(schema.jobs.id, id));
    return c.json({ ok: true }, 200);
  })
  .get("/:id/updates", async (c) => {
    const id = Number(c.req.param("id"));
    const list = await db
      .select()
      .from(schema.progressUpdates)
      .where(eq(schema.progressUpdates.jobId, id))
      .orderBy(desc(schema.progressUpdates.createdAt));
    const withUrls = await Promise.all(
      list.map(async (u) => {
        let photoUrl: string | null = null;
        if (u.photoKey) {
          photoUrl = await getSignedUrl(
            s3,
            new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: u.photoKey }),
            { expiresIn: 3600 },
          );
        }
        return { ...u, photoUrl };
      }),
    );
    return c.json({ updates: withUrls }, 200);
  })
  .post("/:id/progress", zValidator("json", progressSchema), async (c) => {
    const id = Number(c.req.param("id"));
    const body = c.req.valid("json");
    const now = new Date();

    const [job] = await db.select().from(schema.jobs).where(eq(schema.jobs.id, id));
    if (!job) return c.json({ error: "not found" }, 404);

    const [update] = await db
      .insert(schema.progressUpdates)
      .values({
        jobId: id,
        workerId: body.workerId ?? null,
        status: body.status,
        note: body.note ?? "",
        photoKey: body.photoKey ?? null,
      })
      .returning();

    const jobUpdates: Partial<typeof schema.jobs.$inferInsert> = {
      status: body.status,
      lastUpdateAt: now,
    };
    if (body.status === "in_progress" && !job.startedAt) jobUpdates.startedAt = now;
    if (body.status === "completed") jobUpdates.completedAt = now;

    const [updatedJob] = await db.update(schema.jobs).set(jobUpdates).where(eq(schema.jobs.id, id)).returning();

    return c.json({ update, job: updatedJob }, 201);
  });

export const dashboard = new Hono().get("/stats", async (c) => {
  const list = await db.select().from(schema.jobs);
  const enriched = await Promise.all(list.map(enrichJob));

  const byStatus: Record<string, number> = {};
  for (const j of enriched) {
    byStatus[j.status] = (byStatus[j.status] ?? 0) + 1;
  }

  const stuckJobs = enriched.filter((j) => j.stuck);
  const overdueJobs = enriched.filter((j) => j.overdue);

  return c.json(
    {
      total: enriched.length,
      byStatus,
      stuckJobs,
      overdueJobs,
      alerts: stuckJobs.length + overdueJobs.length,
    },
    200,
  );
});
