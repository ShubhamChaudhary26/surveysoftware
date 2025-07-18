// routes/surveyRoutes.js
import express from "express";
import { createSurvey, updateSurvey, getSurvey, getAllSurveys, deleteSurvey, getSurveyResponses, getSurveyStats } from "../controllers/surveyController";
import { saveResponse, upload } from "../controllers/respondentController"; // ✅ Import add करें

const router = express.Router();

router.post("/", createSurvey);
router.put("/:id", updateSurvey);
router.get("/:id", getSurvey);
router.get("/", getAllSurveys);
router.delete("/:id", deleteSurvey);
router.get("/responses/:id", getSurveyResponses);
router.get("/stats", getSurveyStats);

// ✅ Response save करने के लिए route add करें
router.post("/:id/responses", upload.array('files'), saveResponse);

export default router;
