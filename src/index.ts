import http from "http";
import { config } from "./configs/index.config.js";
import logger from "./configs/logger.js";
import { connectDB } from "./configs/configDB.js";
import createApp from "./app.js";
import { initializeRedis } from "./utils/redisHealthCheck.js";

const gracefulShutdown = async (server: http.Server) => {
    server.close(() => {
        logger.info("Server is shutting down gracefully.");
        console.log("Server is shutting down gracefully.");
        process.exit(0);
    });

    setTimeout(() => {
        logger.info("Server is shutting down force fully.");
        console.log("Server is shutting down force fully.");
        process.exit(1);
    }, 5000);
};


const createServer = async () => {
    try {
        const app = createApp();
        const server = http.createServer(app);
        await connectDB();
        await initializeRedis();

        const PORT = config.PORT || 9999;

        server.listen(PORT, () => {
            logger.info(`Server is running at the port ${PORT}`);
            console.log(`Server is running at the port ${PORT}`);
        });

        process.on("SIGTERM", () => gracefulShutdown(server));
        process.on("SIGINT", () => gracefulShutdown(server));

    } catch (error) {
        console.log("Failed to start server.", error);
        logger.error("Failed to start server.", error);
        process.exit(1);
    }
};

createServer();