import { Redis } from "@upstash/redis";
import type { Progress } from "./types";

// Upstash from the Vercel Marketplace sets KV_REST_API_*; a direct Upstash setup uses UPSTASH_REDIS_REST_*.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;

const KEY = "oss-race:progress";

// Without Redis (local development) progress lives in memory and resets on restart.
const memory = new Map<string, Progress>();

export const usingMemoryStore = redis === null;

export async function getAllProgress(): Promise<Record<string, Progress>> {
  if (!redis) {
    return Object.fromEntries(memory);
  }
  const all = await redis.hgetall<Record<string, Progress>>(KEY);
  return all ?? {};
}

export async function getProgress(id: string): Promise<Progress> {
  if (!redis) {
    return memory.get(id) ?? { status: "todo", screenshots: [] };
  }
  return (await redis.hget<Progress>(KEY, id)) ?? { status: "todo", screenshots: [] };
}

export async function setProgress(id: string, progress: Progress): Promise<void> {
  if (!redis) {
    memory.set(id, progress);
    return;
  }
  await redis.hset(KEY, { [id]: progress });
}
