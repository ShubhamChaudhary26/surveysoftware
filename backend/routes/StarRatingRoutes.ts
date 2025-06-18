import express from "express";
import { SubmitRating } from "../controllers/StarratingController";

const router = express.Router();

router.post("/submit-rating", SubmitRating);

export default router;