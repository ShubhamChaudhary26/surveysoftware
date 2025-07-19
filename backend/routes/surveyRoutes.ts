// routes/surveyRoutes.js
import express from "express";
import { createSurvey, updateSurvey, getSurvey, getAllSurveys, deleteSurvey, getSurveyResponses, getSurveyStats } from "../controllers/surveyController";


const router = express.Router();

router.post("/", createSurvey);
router.put("/:id", updateSurvey);
router.get("/:id", getSurvey);
router.get("/", getAllSurveys);
router.delete("/:id", deleteSurvey);
router.get("/responses/:id", getSurveyResponses);
router.get("/stats", getSurveyStats);



export default router;
