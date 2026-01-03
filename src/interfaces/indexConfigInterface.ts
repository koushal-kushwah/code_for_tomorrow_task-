export interface Config {
    PORT: number;
    CORS: string;
    JWT_SECRET: string;
    JWT_EXPIN: string;
    DB_STRING: string;
    API_Key: string,
    BASE_URL: string,
    REDIS_HOST: string,
    REDIS_PORT: number,
    REDIS_PASSWORD: string,
}