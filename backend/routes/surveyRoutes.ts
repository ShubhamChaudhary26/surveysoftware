import express from "express";
import { createSurvey, updateSurvey, getSurvey, getAllSurveys, deleteSurvey, getSurveyResponses, getSurveyStats } from "../controllers/surveyController";
import multer from 'multer';  // New import for file uploads

const router = express.Router();

// Configure Multer for memory storage (processes files in memory for direct upload to BunnyCDN)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Routes with Multer for file uploads on create and update
router.post("/", upload.array('images'), createSurvey);  // Handles multiple images
router.put("/:id", upload.array('images'), updateSurvey);  // Handles multiple images

// Other routes remain unchanged
router.get("/:id", getSurvey);
router.get("/", getAllSurveys);
router.delete("/:id", deleteSurvey);
router.get("/responses/:id", getSurveyResponses);
router.get("/stats", getSurveyStats);

export default router;
