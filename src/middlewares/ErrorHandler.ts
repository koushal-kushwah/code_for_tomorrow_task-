import type { Request, Response, NextFunction, ErrorRequestHandler } from "express";
import ApiError from "./ApiError.js";
import logger from "../configs/logger.js";

export const errorHandler: ErrorRequestHandler = (
    err: any,
    req: Request,
    res: Response,
    next: NextFunction,
) => {

    if (!err) {
        return res.status(500).json({
            success: false,
            status: 500,
            message: "Internal Server Error."
        });
    };

    const isApiError = err instanceof ApiError;
    const statusCode = ApiError ? err.statusCode : 500;
    const message = ApiError ? err.message : "Internal Server Error.";


    if (statusCode >= 500) {
        console.log(err.stack || err.message);
        logger.error(err.stack || err.message);
    } else {
        console.log(err.message);
        logger.error(err.message);
    };

    return res.status(statusCode).json({
        success: false,
        status: statusCode,
        message: message,
    })
}
