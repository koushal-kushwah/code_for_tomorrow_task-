import { redis } from "../configs/redis.js";

// Set value with optional expiration
export async function redisSet(
    key: string,
    value: any,
    expireInSeconds?: number
): Promise<void> {
    const stringValue = JSON.stringify(value);

    if (expireInSeconds) {
        await redis.setex(key, expireInSeconds, stringValue);
    } else {
        await redis.set(key, stringValue);
    }
}

// Get value with type safety
export async function redisGet<T>(key: string): Promise<T | null> {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
}

// Delete key(s)
export async function redisDelete(key: string): Promise<void> {
    await redis.del(key);
}

// Check if key exists
export async function redisExists(key: string): Promise<boolean> {
    const result = await redis.exists(key);
    return result === 1;
}

// Get time to live for key
export async function redisTTL(key: string): Promise<number> {
    return await redis.ttl(key);
}

// Set with expiration in hours
export async function redisSetHours(
    key: string,
    value: any,
    hours: number
): Promise<void> {
    const seconds = hours * 3600;
    await redisSet(key, value, seconds);
}

// Set with expiration in minutes
export async function redisSetMinutes(
    key: string,
    value: any,
    minutes: number
): Promise<void> {
    const seconds = minutes * 60;
    await redisSet(key, value, seconds);
}

// Flush all data (use with caution!)
export async function redisFlushAll(): Promise<void> {
    await redis.flushall();
}