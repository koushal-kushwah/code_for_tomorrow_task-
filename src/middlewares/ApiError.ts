export default class ApiError extends Error {
    statusCode: number;
    isOptional: boolean;

    constructor(
        statusCode: number,
        message: string,
        isOptional: boolean = true,
    ) {
        super(message);
        this.statusCode = statusCode;
        this.isOptional = isOptional;
        Error.captureStackTrace(this, this.constructor)
    }
}

