import express from "express";
import { saveResponse, upload, getSurveyResponses } from "../controllers/respondentController";

const router = express.Router();

router.post("/", upload.any(), saveResponse);
router.get("/:surveyId", getSurveyResponses); // Add GET route for fetching responses

export default router;