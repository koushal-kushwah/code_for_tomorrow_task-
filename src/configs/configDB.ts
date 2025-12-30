import mongoose from "mongoose";
import logger from "./logger.js";
import { config } from "./index.config.js";

export const connectDB = async (): Promise<void> => {
    try {
        const connect = await mongoose.connect(config.DB_STRING)
        logger.info(`MongoDB connected ${connect.connection.host}`);
        console.log(`MongoDB connected ${connect.connection.host}`);
    } catch (error) {
        logger.error("Database connection error:", error);
        console.error("Database connection error:", error);
        process.exit(1);
    }
}