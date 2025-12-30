import { config } from "./configs/index.config.js";
import type { Express } from "express";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorHandler } from "./middlewares/ErrorHandler.js";
import router from "./routers/index.router.js";


const createApp = (): Express => {

    const app = express();

    app.use(cors({
        origin: config.CORS,
        credentials: true,
        exposedHeaders: ["Content-Type, Authorization"]
    }));

    app.use(express.json({ limit: "50mb" }));
    app.use(express.urlencoded({ extended: true, limit: "50mb" }))
    app.use(cookieParser());
    app.use("/api/v1", router);
    app.use(errorHandler)

    return app;
}

export default createApp;