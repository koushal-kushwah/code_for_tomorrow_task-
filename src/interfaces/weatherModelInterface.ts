import mongoose, { Document } from "mongoose";

export interface IForrcastDay {
    min: number,
    max: number,
};

export interface IForecast {
    day1: IForrcastDay,
    day2: IForrcastDay,
    day3: IForrcastDay,
    day4: IForrcastDay,
    day5: IForrcastDay,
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