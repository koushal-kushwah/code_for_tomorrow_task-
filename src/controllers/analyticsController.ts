import type { Request, Response, NextFunction } from "express";
import { config } from "../configs/index.config.js";
import ApiError from "../middlewares/ApiError.js";
import WeatherRecord from "../models/WeatherModel.js";
import { successResponse } from "../utils/successResponse.js";
import axios from "axios";
import logger from "../configs/logger.js";
import mongoose from "mongoose";
import type { IForecast, IWeatherRecord } from "../interfaces/weatherModelInterface.js";
import {
    cacheWeatherData,
    getCachedWeather,
    cacheMultipleCities,
    getCachedMultipleCities,
    deleteWeatherCache
} from "../services/redis.service.js";
import { redis } from "../configs/redis.js"

// Helper function to fetch from API
async function fetchCityWeather(city: string) {
    try {
        const response = await axios.get(
            `${config.BASE_URL}${city}&days=5&aqi=yes&alerts=yes`
        );
        return response.data;
    } catch (error) {
        throw new ApiError(500, `Failed to fetch data for ${city}`);
    }
}

function extractForecastData(forecastData: any): IForecast {
    const forecastDays = forecastData.forecastday.slice(0, 5);

    return {
        day1: {
            min: forecastDays[0]?.day.mintemp_c || 0,
            max: forecastDays[0]?.day.maxtemp_c || 0
        },
        day2: {
            min: forecastDays[1]?.day.mintemp_c || 0,
            max: forecastDays[1]?.day.maxtemp_c || 0
        },
        day3: {
            min: forecastDays[2]?.day.mintemp_c || 0,
            max: forecastDays[2]?.day.maxtemp_c || 0
        },
        day4: {
            min: forecastDays[3]?.day.mintemp_c || 0,
            max: forecastDays[3]?.day.maxtemp_c || 0
        },
        day5: {
            min: forecastDays[4]?.day.mintemp_c || 0,
            max: forecastDays[4]?.day.maxtemp_c || 0
        }
    };
}

function checkWarning(currentTemp: number, threshold = 35) {
    return currentTemp > threshold ? `Temperature > ${threshold}°C` : null;
}

// Format city data
function formatCityData(rawData: any) {
    return {
        city: rawData.location.name,
        country: rawData.location.country,
        temperature: rawData.current.temp_c,
        description: rawData.current.condition.text,
        humidity: rawData.current.humidity,
        windSpeed: rawData.current.wind_kph,
        forecast: extractForecastData(rawData.forecast),
        warning: checkWarning(rawData.current.temp_c),
        timestamp: new Date()
    };
}

export const fetchMultipleCitiesController = async (
    req: Request<{}, {}, { cities: string[] }>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { cities } = req.body;
        if (!cities || !Array.isArray(cities)) {
            throw new ApiError(400, "Cities array is required");
        }

        // Sort cities for consistent cache key
        const sortedCities = [...cities].sort();

        // Try to get from cache first
        const cacheKey = sortedCities.join(',');
        const cachedData = await getCachedMultipleCities(sortedCities);

        if (cachedData) {
            logger.info(`Cache hit for cities: ${cacheKey}`);
            return successResponse(
                res,
                true,
                "Weather analytics from cache",
                cachedData
            );
        }

        logger.info(`Cache miss for cities: ${cacheKey}`);
        const weatherDataList = [];

        for (const city of cities) {
            // Try to get individual city from cache
            const cachedCityData = await getCachedWeather(city);

            let cityData;
            if (cachedCityData) {
                logger.info(`Cache hit for city: ${city}`);
                cityData = cachedCityData;
            } else {
                logger.info(`Cache miss for city: ${city}, fetching from API`);
                const rawData = await fetchCityWeather(city);
                cityData = formatCityData(rawData);

                // Cache individual city data
                await cacheWeatherData(city, cityData, 10); // 10 minutes

                // Save to MongoDB
                await WeatherRecord.findOneAndUpdate(
                    { city: cityData.city },
                    cityData,
                    { upsert: true, new: true }
                );
            }

            weatherDataList.push(cityData);
        }

        // Calculate analytics
        const temperatures = weatherDataList.map(d => d.temperature);
        const averageTemperature = temperatures.reduce((a, b) => a + b, 0) / temperatures.length;
        const highestTemperature = Math.max(...temperatures);
        const lowestTemperature = Math.min(...temperatures);

        const highestCity = weatherDataList.find(d => d.temperature === highestTemperature);
        const lowestCity = weatherDataList.find(d => d.temperature === lowestTemperature);
        const hotCities = weatherDataList
            .filter(d => d.temperature > 35)
            .map(d => d.city);

        const analyticsResult = {
            averageTemperature: parseFloat(averageTemperature.toFixed(1)),
            highestTemperature: {
                city: highestCity?.city || cities[0],
                temp: highestTemperature
            },
            lowestTemperature: {
                city: lowestCity?.city || cities[0],
                temp: lowestTemperature
            },
            hotCities: hotCities,
            allData: weatherDataList,
            cached: false,
            timestamp: new Date()
        };

        // Cache the entire analytics result
        await cacheMultipleCities(sortedCities, analyticsResult, 10);

        successResponse(
            res,
            true,
            "Weather analytics fetched successfully",
            { ...analyticsResult, cached: false }
        );
    } catch (error) {
        next(error);
    }
};

export const fetchSingleCityController = async (
    req: Request<{ name: string }, {}, {}>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const cityName = req.params.name;

        // Try cache first
        const cachedData = await getCachedWeather(cityName);

        if (cachedData) {
            logger.info(`Cache hit for city: ${cityName}`);
            return successResponse(
                res,
                true,
                "City data from cache",
                { ...cachedData, cached: true }
            );
        }

        logger.info(`Cache miss for city: ${cityName}`);

        // Try database
        const cityData = await WeatherRecord.findOne({
            city: new RegExp(cityName, 'i')
        });

        if (cityData) {
            // Cache the database result
            const formattedData = {
                city: cityData.city,
                currentTemperature: cityData.temperature,
                forecast: cityData.forecast || null,
                warning: cityData.warning || null,
                lastUpdated: cityData.timestamp
            };

            await cacheWeatherData(cityName, formattedData, 10);

            return successResponse(
                res,
                true,
                "City data from database",
                { ...formattedData, cached: false }
            );
        }

        // Fetch from API as last resort
        const rawData = await fetchCityWeather(cityName);
        const formattedData = formatCityData(rawData);

        // Cache the API result
        await cacheWeatherData(cityName, formattedData, 10);

        // Save to database
        await WeatherRecord.findOneAndUpdate(
            { city: formattedData.city },
            formattedData,
            { upsert: true, new: true }
        );

        successResponse(
            res,
            true,
            "City data from API",
            {
                city: formattedData.city,
                currentTemperature: formattedData.temperature,
                forecast: formattedData.forecast,
                warning: formattedData.warning,
                lastUpdated: formattedData.timestamp,
                cached: false
            }
        );
    } catch (error) {
        next(error);
    }
};

// Clear cache endpoint (optional - for testing or admin use)
export const clearWeatherCacheController = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { city } = req.query;

        if (city && typeof city === 'string') {
            await deleteWeatherCache(city);
            successResponse(res, true, `Cache cleared for ${city}`);
        } else {
            // Clear all weather cache
            const keys = await redis.keys('weather:*');
            if (keys.length > 0) {
                await redis.del(...keys);
            }
            successResponse(res, true, "All weather cache cleared");
        }
    } catch (error) {
        next(error);
    }
};




