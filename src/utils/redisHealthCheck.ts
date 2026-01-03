import { redis } from "../configs/redis.js";

export async function checkRedisHealth(): Promise<boolean> {
    try {
        await redis.ping();
        console.log("Redis is connected and healthy");
        return true;
    } catch (error) {
        console.error("Redis connection failed:", error);
        return false;
    }
}

// Call this during server startup
export async function initializeRedis(): Promise<void> {
    const isHealthy = await checkRedisHealth();
    if (!isHealthy) {
        console.warn("Redis is not available, running without cache");
    }
}