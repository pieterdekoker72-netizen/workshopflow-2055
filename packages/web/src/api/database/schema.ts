import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const workers = sqliteTable("workers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  role: text("role").notNull().default("Fabricator"),
  avatarColor: text("avatar_color").notNull().default("#F5A623"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// STATUS values: not_started | in_progress | waiting_parts | waiting_approval | quality_check | blocked | completed
// PRIORITY values: normal | high | urgent

export const jobs = sqliteTable("jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobCode: text("job_code").notNull().unique(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  material: text("material").notNull().default(""),
  resourcesNeeded: text("resources_needed").notNull().default(""),
  assignedWorkerId: integer("assigned_worker_id").references(() => workers.id),
  status: text("status").notNull().default("not_started"),
  priority: text("priority").notNull().default("normal"),
  deadline: integer("deadline", { mode: "timestamp" }),
  etaHours: integer("eta_hours").notNull().default(0), // estimated hours remaining from creation
  startedAt: integer("started_at", { mode: "timestamp" }),
  completedAt: integer("completed_at", { mode: "timestamp" }),
  lastUpdateAt: integer("last_update_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const progressUpdates = sqliteTable("progress_updates", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobs.id),
  workerId: integer("worker_id").references(() => workers.id),
  status: text("status").notNull(),
  note: text("note").notNull().default(""),
  photoKey: text("photo_key"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull()
    .$defaultFn(() => new Date()),
});
