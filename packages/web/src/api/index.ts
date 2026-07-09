import { Hono } from 'hono';
import { cors } from "hono/cors"
import { workers } from "./routes/workers";
import { jobs, dashboard } from "./routes/jobs";
import { upload } from "./routes/upload";

const app = new Hono()
  .basePath('api')
  .use(cors({ origin: (origin) => origin ?? "*", credentials: true, exposeHeaders: ["set-auth-token"] }))
  .get('/ping', (c) => c.json({ message: `Pong! ${Date.now()}` }, 200))
  .get('/health', (c) => c.json({ status: 'ok' }, 200))
  .route("/workers", workers)
  .route("/jobs", jobs)
  .route("/dashboard", dashboard)
  .route("/upload", upload);

export type AppType = typeof app;
export default app;
