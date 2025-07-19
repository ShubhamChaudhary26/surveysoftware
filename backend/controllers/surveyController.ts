 import { Request, Response } from "express";
import Survey from "../models/survey";
import ResponseModel from "../models/response";
import { Survey as SurveyType } from "../interfaces/ISurvey";
import { getTotalRespondents } from "./respondentController";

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
    const { title, description, questions, status } = req.body;
    console.log("Received update data for surveyId:", req.params.id, JSON.stringify(req.body, null, 2));
    if (!title || !description || !questions || !Array.isArray(questions)) {
      res.status(400).json({ error: "Missing required fields: title, description, or questions" });
      return;
    }
    const survey = await Survey.findOneAndUpdate(
      { surveyId: req.params.id },
      { title, description, questions, status, updatedAt: new Date() },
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

export const getAllSurveys = async (req: Request, res: Response): Promise<void> => {
  try {
    const surveys = await Survey.find().lean();
    console.log("Fetched surveys:", surveys);
    res.json({ data: surveys });
  } catch (error: any) {
    console.error("Error fetching surveys:", error.message);
    res.status(500).json({ error: "Failed to fetch surveys", details: error.message });
  }
};

export const deleteSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const survey = await Survey.findOneAndDelete({ surveyId: id });
    if (!survey) {
      res.status(404).json({ error: "Survey not found" });
      return;
    }
    res.json({ message: "Survey deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting survey:", error.message);
    res.status(500).json({ error: "Failed to delete survey", details: error.message });
  }
};

export const getSurveyResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const responses = await ResponseModel.find({ surveyId: id }).lean();
    const formattedResponses = responses.map((response) => ({
      respondentId: response.respondentId,
      answers: response.answers,
      submittedAt: response.submittedAt,
    }));
    res.json({ data: formattedResponses });
  } catch (error: any) {
    console.error("Error fetching survey responses:", error.message);
    res.status(500).json({ error: "Failed to fetch survey responses", details: error.message });
  }
};

export const getSurveyStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.query;
    if (surveyId) {
      const survey = await Survey.findOne({ surveyId });
      if (!survey) {
        console.error("Survey not found for surveyId:", surveyId);
        res.status(404).json({ error: `Survey not found for surveyId: ${surveyId}` });
        return;
      }
    }

    // Count surveys and respondents
    const query = surveyId ? { surveyId } : {};
    const totalSurveys = await Survey.countDocuments(query);
    const activeSurveys = await Survey.countDocuments({ ...query, status: "active" });
    const publishedSurveys = await Survey.countDocuments({ ...query, status: "published" });
    const completedSurveys = await Survey.countDocuments({ ...query, status: "completed" }); // Count completed surveys
    const totalRespondents = await getTotalRespondents(surveyId as string);

    const stats = {
      totalSurveys,
      activeSurveys,
      publishedSurveys,
      completedSurveys,
      totalRespondents,
    };
    console.log("Stats:", stats);

    if (totalSurveys === 0) {
      console.warn("No surveys found in database");
    }

    res.json(stats);
  } catch (error: any) {
    console.error("Error in getSurveyStats:", {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ error: "Failed to fetch survey stats", details: error.message });
  }
};
