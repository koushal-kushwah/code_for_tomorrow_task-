import dotenv from 'dotenv';
import type { Config } from '../interfaces/indexConfigInterface.js';
dotenv.config();


export const config: Config = {
    PORT: parseInt(process.env.PORT || "9999"),
    CORS: process.env.CORS || '*',
    JWT_SECRET: process.env.JWT_SECRET || "skjd12233@&KDJKHDKH@989888028",
    JWT_EXPIN: process.env.JWT_EXPIN || "1d",
    DB_STRING: process.env.DB_STRING || "mongodb://localhost:27017/ts_practice2",
    API_Key: process.env.API_Key || "7d771bd17648430d94473024252912",
    BASE_URL: process.env.BASE_URL || "http://api.weatherapi.com/v1/forecast.json?key=7d771bd17648430d94473024252912&q=",
    REDIS_HOST: process.env.REDIS_HOST || "redis-13242.c264.ap-south-1-1.ec2.cloud.redislabs.com",
    REDIS_PORT: parseInt(process.env.REDIS_PORT || "13242"),
    REDIS_PASSWORD: process.env.REDIS_PASSWORD || 'oYgGSE1Cnkm7Lufbbve5IOpix9bIBDLB',
}

