// src/models/WeatherModel.ts
import * as mongoose from 'mongoose';
import type { IWeatherRecord, IForecastDay, IForecast } from '../interfaces/weatherModelInterface.js';

const ForecastDaySchema = new mongoose.Schema<IForecastDay>({
    min: { type: Number, required: true },
    max: { type: Number, required: true }
}, { _id: false });

const ForecastSchema = new mongoose.Schema<IForecast>({
    day1: { type: ForecastDaySchema, required: true },
    day2: { type: ForecastDaySchema, required: true },
    day3: { type: ForecastDaySchema, required: true },
    day4: { type: ForecastDaySchema, required: true },
    day5: { type: ForecastDaySchema, required: true }
}, { _id: false });

const WeatherSchema: mongoose.Schema = new mongoose.Schema<IWeatherRecord>({
    city: { type: String, required: true },
    country: { type: String, required: true },
    temperature: { type: Number, required: true },
    description: { type: String, required: true },
    humidity: { type: Number, required: true },
    windSpeed: { type: Number, required: true },
    forecast: { type: ForecastSchema, required: true },
    warning: { type: String, default: null },
    timestamp: { type: Date, default: Date.now },
});

export default mongoose.model<IWeatherRecord>('WeatherRecord', WeatherSchema);