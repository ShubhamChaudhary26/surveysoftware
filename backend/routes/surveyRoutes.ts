import express from "express";
import { createSurvey, updateSurvey, getSurvey } from "../controllers/surveyController";

const router = express.Router();

router.post("/", createSurvey);
router.put("/:id", updateSurvey);
router.get("/:id", getSurvey);

export default router;