import { Redis } from "ioredis";
import { config } from "./index.config.js";

export function createRedisClient() {
    return new Redis({
        host: config.REDIS_HOST,
        port: config.REDIS_PORT,
        password: config.REDIS_PASSWORD,
    });
}

export const redis = createRedisClient();