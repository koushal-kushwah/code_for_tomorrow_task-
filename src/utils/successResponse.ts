import type { Response } from "express";

interface successResponseDate {
    [key: string]: any;
}

export const successResponse = (
    res: Response,
    _success: boolean,
    message: string,
    data: successResponseDate = {},
    statusCode: number = 200,
): void => {
    res.status(statusCode).json({
        success: true,
        status: statusCode,
        message,
        data,
    })
}