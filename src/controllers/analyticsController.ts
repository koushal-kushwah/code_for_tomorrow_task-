import type { Request, Response, NextFunction } from "express";
import { config } from "../configs/index.config.js";
import ApiError from "../middlewares/ApiError.js";
import WeatherRecord from "../models/WeatherModel.js";
import { successResponse } from "../utils/successResponse.js";
import axios from "axios";
import logger from "../configs/logger.js";
import mongoose from "mongoose";
import type { IForecast, IWeatherRecord } from "../interfaces/weatherModelInterface.js";

// Helper 1: Ek city ka data fetch karega
async function fetchCityWeather(city: string) {
    try {
        const response = await axios.get(`${config.BASE_URL}${city}&days=5&aqi=yes&alerts=yes`);
        return response.data;
    } catch (error) {
        throw new ApiError(500, `Failed to fetch data for ${city}`);
    }
}

// Helper 2: Forecast data extract karega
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

// Helper 3: Warning check karega
function checkWarning(currentTemp: number, threshold = 35) {
    return currentTemp > threshold ? `Temperature > ${threshold}°C` : null;
}

// Main Controller Function
// export const fetchMultipleCitiesController = async (
//     req: Request<{}, {}, { cities: string[] }>,
//     res: Response,
//     next: NextFunction
// ): Promise<void> => {
//     try {
//         const { cities } = req.body;
//         if (!cities || !Array.isArray(cities)) {
//             throw new ApiError(400, "Cities array is required");
//         }

//         const weatherDataList = [];
//         const allTemperatures = [];

//         // Har city ke liye data fetch karo
//         for (const city of cities) {
//             const rawData = await fetchCityWeather(city);

//             const currentTemp = rawData.current.temp_c;
//             allTemperatures.push(currentTemp);

//             const cityData = {
//                 city: rawData.location.name,
//                 country: rawData.location.country,
//                 temperature: currentTemp,
//                 description: rawData.current.condition.text,
//                 humidity: rawData.current.humidity,
//                 windSpeed: rawData.current.wind_kph,
//                 forecast: extractForecastData(rawData.forecast),
//                 warning: checkWarning(currentTemp)
//             };

//             // Database mein save karo
//             await WeatherRecord.findOneAndUpdate(
//                 { city: cityData.city },
//                 cityData,
//                 { upsert: true, new: true }
//             );

//             weatherDataList.push(cityData);
//         }

//         // Analytics calculate karo
//         const averageTemp = allTemperatures.reduce((a, b) => a + b, 0) / allTemperatures.length;
//         const highestTemp = Math.max(...allTemperatures);
//         const lowestTemp = Math.min(...allTemperatures);
//         const highestCity = weatherDataList.find(d => d.temperature === highestTemp);
//         const lowestCity = weatherDataList.find(d => d.temperature === lowestTemp);
//         const hotCities = weatherDataList.filter(d => d.warning).map(d => d.city);

//         // Response banao
//         const analyticsResult = {
//             averageTemperature: parseFloat(averageTemp.toFixed(1)),
//             highestTemperature: { city: highestCity?.city, temp: highestTemp },
//             lowestTemperature: { city: lowestCity?.city, temp: lowestTemp },
//             hotCities: hotCities,
//             allData: weatherDataList
//         };

//         successResponse(res, true, "Weather analytics fetched successfully", analyticsResult);

//     } catch (error) {
//         next(error);
//     }
// };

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

        const weatherDataList = [];

        // Pehle saare cities ka data fetch aur save karo
        for (const city of cities) {
            const rawData = await fetchCityWeather(city);

            const cityData = {
                city: rawData.location.name,
                country: rawData.location.country,
                temperature: rawData.current.temp_c,
                description: rawData.current.condition.text,
                humidity: rawData.current.humidity,
                windSpeed: rawData.current.wind_kph,
                forecast: extractForecastData(rawData.forecast),
                warning: checkWarning(rawData.current.temp_c)
            };

            await WeatherRecord.findOneAndUpdate(
                { city: cityData.city },
                cityData,
                { upsert: true, new: true }
            );

            weatherDataList.push(cityData);
        }

        // Ab aggregation pipeline use karo
        const aggregationResult = await WeatherRecord.aggregate([
            // Step 1: Sirf request ki cities filter karo
            {
                $match: {
                    city: { $in: cities }
                }
            },
            // Step 2: Group karo aur calculations karo
            {
                $group: {
                    _id: null,
                    averageTemperature: { $avg: "$temperature" },
                    highestTemperature: { $max: "$temperature" },
                    lowestTemperature: { $min: "$temperature" },
                    allCities: { $push: "$$ROOT" }
                }
            },
            // Step 3: Unwind karo taaki har city ko alag se process kar sakein
            {
                $unwind: "$allCities"
            },
            // Step 4: Hot cities filter karo
            {
                $group: {
                    _id: null,
                    averageTemperature: { $first: "$averageTemperature" },
                    highestTemperature: { $first: "$highestTemperature" },
                    lowestTemperature: { $first: "$lowestTemperature" },
                    allCities: { $push: "$allCities" },
                    hotCities: {
                        $push: {
                            $cond: [
                                { $gt: ["$allCities.temperature", 35] },
                                "$allCities.city",
                                null
                            ]
                        }
                    }
                }
            },
            // Step 5: Null values remove karo
            {
                $project: {
                    averageTemperature: 1,
                    highestTemperature: 1,
                    lowestTemperature: 1,
                    allCities: 1,
                    hotCities: {
                        $filter: {
                            input: "$hotCities",
                            as: "city",
                            cond: { $ne: ["$$city", null] }
                        }
                    }
                }
            }
        ]);

        // Aggregation result se data extract karo
        const result = aggregationResult[0] || {};

        // Highest aur lowest temperature wali cities find karo
        const highestCity = weatherDataList.find(d => d.temperature === result.highestTemperature);
        const lowestCity = weatherDataList.find(d => d.temperature === result.lowestTemperature);

        // Final response banao
        const analyticsResult = {
            averageTemperature: parseFloat((result.averageTemperature || 0).toFixed(1)),
            highestTemperature: {
                city: highestCity?.city || cities[0],
                temp: result.highestTemperature || 0
            },
            lowestTemperature: {
                city: lowestCity?.city || cities[0],
                temp: result.lowestTemperature || 0
            },
            hotCities: result.hotCities || [],
            allData: weatherDataList
        };

        successResponse(res, true, "Weather analytics fetched successfully", analyticsResult);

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
        const cityData = await WeatherRecord.findOne({ city: new RegExp(cityName, 'i') });

        if (!cityData) {
            throw new ApiError(404, `City ${cityName} not found in database`);
        }

        // TypeScript ko batao ki yeh IWeatherRecord hai
        const typedCityData = cityData as mongoose.Document & IWeatherRecord & {
            forecast?: any;
            warning?: string | null;
        };

        const response = {
            city: (cityData as any).city,
            currentTemperature: (cityData as any).temperature,
            forecast: (cityData as any).forecast || null,
            warning: (cityData as any).warning || null,
            lastUpdated: (cityData as any).timestamp
        };

        successResponse(res, true, "City data retrieved", response);
    } catch (error) {
        next(error);
    }
};


export const fetchWeatherForcastController = async (
    req: Request<{}, {}, { city: string }>,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const { city } = req.body;

        // Pehle database check karo
        const existingData = await WeatherRecord.findOne({ city });
        if (existingData) {
            return successResponse(res, true, "Data from database", existingData);
        }

        // Agar database mein nahi hai, toh API se fetch karo
        const API_KEY = config.API_Key;
        const response = await axios.get(`${config.BASE_URL}${city}&days=5`);
        const data = response.data;

        // Naye format mein data save karo
        const weatherRecord = new WeatherRecord({
            city: data.location.name,
            country: data.location.country,
            temperature: data.current.temp_c,
            description: data.current.condition.text,
            humidity: data.current.humidity,
            windSpeed: data.current.wind_kph,
            forecast: extractForecastData(data.forecast),
            warning: checkWarning(data.current.temp_c)
        });

        await weatherRecord.save();
        successResponse(res, true, "Weather data fetched and saved", weatherRecord);

    } catch (error) {
        logger.error("Fetch weather controller error:", error);
        next(error);
    }
}