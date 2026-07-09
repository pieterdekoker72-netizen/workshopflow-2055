import { db } from "./database";
import * as schema from "./database/schema";

async function seed() {
  const existingWorkers = await db.select().from(schema.workers);
  if (existingWorkers.length > 0) {
    console.log("Already seeded, skipping.");
    return;
  }

  const workerData = [
    { name: "Johan Pretorius", role: "Welder", avatarColor: "#F5A623" },
    { name: "Sipho Ndlovu", role: "Fabricator", avatarColor: "#3B82F6" },
    { name: "Riaan Botha", role: "CNC Operator", avatarColor: "#22C1C3" },
    { name: "Thabo Mokoena", role: "Fitter", avatarColor: "#A78BFA" },
    { name: "Pieter van Wyk", role: "Welder", avatarColor: "#22C55E" },
  ];

  const insertedWorkers = await db.insert(schema.workers).values(workerData).returning();

  const now = Date.now();
  const hours = (h: number) => new Date(now + h * 3600_000);
  const hoursAgo = (h: number) => new Date(now - h * 3600_000);

  const jobData = [
    {
      jobCode: "FAB-1001",
      title: "Steel gate frame - Riverside project",
      description: "Fabricate and weld 3x steel gate frames per spec drawing REV-C.",
      material: "Mild steel 50x50 SHS",
      resourcesNeeded: "MIG welder, angle grinder, 40m SHS tube",
      assignedWorkerId: insertedWorkers[0].id,
      status: "in_progress",
      priority: "high",
      deadline: hours(6),
      etaHours: 8,
      startedAt: hoursAgo(2),
      lastUpdateAt: hoursAgo(1),
    },
    {
      jobCode: "FAB-1002",
      title: "Handrail balustrade set",
      description: "Cut, bend and weld balustrade posts and rails for staircase.",
      material: "Stainless steel 316",
      resourcesNeeded: "TIG welder, pipe bender",
      assignedWorkerId: insertedWorkers[1].id,
      status: "waiting_parts",
      priority: "urgent",
      deadline: hours(-2),
      etaHours: 5,
      startedAt: hoursAgo(10),
      lastUpdateAt: hoursAgo(7),
    },
    {
      jobCode: "FAB-1003",
      title: "Conveyor support brackets x12",
      description: "CNC cut bracket plates and drill mounting holes.",
      material: "6mm mild steel plate",
      resourcesNeeded: "CNC plasma cutter, drill press",
      assignedWorkerId: insertedWorkers[2].id,
      status: "quality_check",
      priority: "normal",
      deadline: hours(24),
      etaHours: 4,
      startedAt: hoursAgo(3),
      lastUpdateAt: hoursAgo(0.5),
    },
    {
      jobCode: "FAB-1004",
      title: "Custom trailer chassis",
      description: "Fit and weld chassis rails, cross members, and hitch mount.",
      material: "Structural steel channel",
      resourcesNeeded: "MIG welder, engine hoist, jig table",
      assignedWorkerId: insertedWorkers[3].id,
      status: "waiting_approval",
      priority: "high",
      deadline: hours(3),
      etaHours: 6,
      startedAt: hoursAgo(12),
      lastUpdateAt: hoursAgo(5),
    },
    {
      jobCode: "FAB-1005",
      title: "Access ladder cage",
      description: "Fabricate safety cage for roof access ladder.",
      material: "Galvanised steel",
      resourcesNeeded: "Welder, galvanising touch-up paint",
      assignedWorkerId: insertedWorkers[4].id,
      status: "not_started",
      priority: "normal",
      deadline: hours(48),
      etaHours: 10,
      lastUpdateAt: hoursAgo(0.1),
    },
    {
      jobCode: "FAB-1006",
      title: "Storage rack repair",
      description: "Repair bent uprights and replace damaged beams on rack 4B.",
      material: "Structural steel",
      resourcesNeeded: "Welder, forklift",
      assignedWorkerId: insertedWorkers[0].id,
      status: "blocked",
      priority: "urgent",
      deadline: hours(1),
      etaHours: 3,
      startedAt: hoursAgo(6),
      lastUpdateAt: hoursAgo(5.5),
    },
    {
      jobCode: "FAB-1007",
      title: "Loading dock bumper brackets",
      description: "Fabricate and install 6x rubber bumper mounting brackets.",
      material: "Mild steel flat bar",
      resourcesNeeded: "Welder, drill",
      assignedWorkerId: insertedWorkers[2].id,
      status: "completed",
      priority: "normal",
      deadline: hoursAgo(-2),
      etaHours: 4,
      startedAt: hoursAgo(20),
      completedAt: hoursAgo(16),
      lastUpdateAt: hoursAgo(16),
    },
  ];

  await db.insert(schema.jobs).values(jobData as any);

  console.log(`Seeded ${insertedWorkers.length} workers and ${jobData.length} jobs.`);
}

seed().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
