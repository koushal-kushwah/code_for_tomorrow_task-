import express from "express";
import analytics from "./analytics.router.js";


const router = express.Router();

router.use("/analytics", analytics);

export default router;