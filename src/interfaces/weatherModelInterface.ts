// src/interfaces/weatherModelInterface.ts
import mongoose, { Document } from "mongoose";

export interface IForecastDay {
    min: number;
    max: number;
}

export interface IForecast {
    day1: IForecastDay;
    day2: IForecastDay;
    day3: IForecastDay;
    day4: IForecastDay;
    day5: IForecastDay;
}

export interface IWeatherRecord extends mongoose.Document {
    city: string;
    country: string;
    temperature: number;
    description: string;
    humidity: number;
    windSpeed: number;
    forecast: IForecast;
    warning: string | null;
    timestamp: Date;
}