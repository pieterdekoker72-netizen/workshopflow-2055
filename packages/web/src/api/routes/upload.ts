import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../lib/s3";

const presignSchema = z.object({
  filename: z.string().min(1),
  contentType: z.string().min(1),
});

export const upload = new Hono()
  .post("/presign", zValidator("json", presignSchema), async (c) => {
    const { filename, contentType } = c.req.valid("json");
    const key = `uploads/${Date.now()}-${filename}`;

    const url = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
        ContentType: contentType,
      }),
      { expiresIn: 600 },
    );

    return c.json({ url, key }, 200);
  })
  .get("/view", async (c) => {
    const key = c.req.query("key");
    if (!key) return c.json({ error: "key required" }, 400);
    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({
        Bucket: process.env.S3_BUCKET,
        Key: key,
      }),
      { expiresIn: 3600 },
    );
    return c.json({ url }, 200);
  });
