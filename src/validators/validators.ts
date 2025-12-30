import type { Request, Response, NextFunction } from "express";
import { body, validationResult } from "express-validator";
import type { ValidationChain } from "express-validator";

export const Validation = (): ValidationChain[] => [];


export const validate = (req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        const formattedErrors = errors.array().map((error) => ({
            field: error.type === "field" ? error.path : error.type,
            message: error.msg,
            type: error.type || "Validation",
        }));

        return res.status(422).json({
            success: false,
            message: "Validation failed",
            errors: formattedErrors,
            errorCount: errors.array().length,
            timeStamp: new Date().toISOString(),
        });
    }

    return next();
}
