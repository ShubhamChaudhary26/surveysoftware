import { Request, Response } from "express";
import Survey from "../models/survey";
import { Survey as SurveyType } from "../interfaces/ISurvey";

export const createSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const surveyData: SurveyType = req.body;
    console.log("Received survey data:", JSON.stringify(surveyData, null, 2));
    if (!surveyData.surveyId || !surveyData.title || !surveyData.description) {
      res.status(400).json({ error: "Missing required fields: surveyId, title, or description" });
      return;
    }
    if (!surveyData.questions || !Array.isArray(surveyData.questions)) {
      res.status(400).json({ error: "Questions must be a non-empty array or empty array" });
      return;
    }
    for (const q of surveyData.questions) {
      if (!q.name || !q.title || !q.type) {
        res.status(400).json({ error: `Invalid question: ${q.name || "unnamed"} - name, title, and type are required` });
        return;
      }
    }
    const survey = new Survey(surveyData);
    await survey.save();
    res.status(201).json({ message: "Survey created", survey });
  } catch (error: any) {
    console.error("Error creating survey:", error);
    if (error.code === 11000) {
      res.status(400).json({ error: "Failed to create survey", details: "Duplicate surveyId" });
    } else if (error.name === "ValidationError") {
      res.status(400).json({ error: "Failed to create survey", details: error.message });
    } else {
      res.status(500).json({ error: "Failed to create survey", details: error.message });
    }
  }
};

export const updateSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { title, description, questions } = req.body;
    console.log("Received update data for surveyId:", req.params.id, JSON.stringify(req.body, null, 2));
    if (!title || !description || !questions || !Array.isArray(questions)) {
      res.status(400).json({ error: "Missing required fields: title, description, or questions" });
      return;
    }
    const survey = await Survey.findOneAndUpdate(
      { surveyId: req.params.id },
      { title, description, questions, updatedAt: new Date() },
      { new: true }
    );
    if (!survey) {
      res.status(404).json({ error: "Survey not found" });
      return;
    }
    res.json({ message: "Survey updated", survey });
  } catch (error: any) {
    console.error("Error updating survey:", error);
    res.status(500).json({ error: "Failed to update survey", details: error.message });
  }
};

export const getSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const survey = await Survey.findOne({ surveyId: req.params.id });
    if (!survey) {
      res.status(404).json({ error: "Survey not found" });
      return;
    }
    res.json(survey);
  } catch (error: any) {
    console.error("Error fetching survey:", error);
    res.status(500).json({ error: "Failed to fetch survey", details: error.message });
  }
};