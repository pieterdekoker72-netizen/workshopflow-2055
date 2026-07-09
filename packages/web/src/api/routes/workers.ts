import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { db } from "../database";
import * as schema from "../database/schema";

const createWorkerSchema = z.object({
  name: z.string().min(1),
  role: z.string().optional(),
  avatarColor: z.string().optional(),
});

export const workers = new Hono()
  .get("/", async (c) => {
    const list = await db.select().from(schema.workers);
    return c.json({ workers: list }, 200);
  })
  .post("/", zValidator("json", createWorkerSchema), async (c) => {
    const body = c.req.valid("json");
    const [worker] = await db
      .insert(schema.workers)
      .values({
        name: body.name,
        role: body.role ?? "Fabricator",
        avatarColor: body.avatarColor ?? "#F5A623",
      })
      .returning();
    return c.json({ worker }, 201);
  })
  .delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    await db.delete(schema.workers).where(eq(schema.workers.id, id));
    return c.json({ ok: true }, 200);
  });
