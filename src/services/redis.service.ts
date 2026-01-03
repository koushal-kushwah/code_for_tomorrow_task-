import {
    redisSet,
    redisGet,
    redisDelete,
    redisExists,
    redisSetMinutes
} from "../redis_service/functions.js";
import { redis } from "../configs/redis.js";

// Cache weather data for a city
export async function cacheWeatherData(
    city: string,
    weatherData: any,
    minutes: number = 10
): Promise<void> {
    const key = `weather:${city.toLowerCase()}`;
    await redisSetMinutes(key, weatherData, minutes);
}

// Get cached weather data
export async function getCachedWeather(
    city: string
): Promise<any | null> {
    const key = `weather:${city.toLowerCase()}`;
    return await redisGet(key);
}

// Cache multiple cities data
export async function cacheMultipleCities(
    cities: string[],
    data: any,
    minutes: number = 10
): Promise<void> {
    const key = `weather:multiple:${cities.sort().join(',')}`;
    await redisSetMinutes(key, data, minutes);
}

// Get cached multiple cities data
export async function getCachedMultipleCities(
    cities: string[]
): Promise<any | null> {
    const key = `weather:multiple:${cities.sort().join(',')}`;
    return await redisGet(key);
}

// Delete weather cache for a city
export async function deleteWeatherCache(city: string): Promise<void> {
    const key = `weather:${city.toLowerCase()}`;
    await redisDelete(key);
}

// Clear all weather cache
export async function clearAllWeatherCache(): Promise<void> {
    // In production, you might want to be more specific
    // This is a simple implementation
    const keys = await redis.keys('weather:*');
    if (keys.length > 0) {
        await redis.del(...keys);
    }
}