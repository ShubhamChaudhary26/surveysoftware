 import { Request, Response } from "express";
import Survey from "../models/Survey";
import ResponseModel from "../models/response";
import { Survey as SurveyType } from "../interfaces/ISurvey";
import { getTotalRespondents } from "./respondentController";
import multer from 'multer';  // New import for file uploads


import { uploadImageToBunny } from '../utils/bunnyUpload';  // Assume this is your upload function from before

// Configure multer for memory storage (or disk if preferred)
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Helper function to process images for questions and choices
async function processImages(questions: any[], files: Express.Multer.File[]) {
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    // Handle question-level image
    const questionImage = files.find(file => file.fieldname === `question_${q.name}_image`);
    if (questionImage) {
      const imageUrl = await uploadImageToBunny(questionImage.buffer, questionImage.originalname);
      q.imageUrl = imageUrl;
    }
    // Handle choice-level images
    if (q.choices) {
      for (let j = 0; j < q.choices.length; j++) {
        const choiceImage = files.find(file => file.fieldname === `question_${q.name}_choice_${j}_image`);
        if (choiceImage) {
          const imageUrl = await uploadImageToBunny(choiceImage.buffer, choiceImage.originalname);
          q.choices[j].imageUrl = imageUrl;
        }
      }
    }
  }
}

export const createSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    // Use multer to handle multiple files
    upload.array('images')(req, res, async (err) => {
      if (err) {
        res.status(500).json({ error: "File upload error", details: err.message });
        return;
      }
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
      // Process images and set URLs
      await processImages(surveyData.questions, req.files as Express.Multer.File[]);
      const survey = new Survey(surveyData);
      await survey.save();
      res.status(201).json({ message: "Survey created", survey });
    });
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
    // Use multer for file uploads in updates as well
    upload.array('images')(req, res, async (err) => {
      if (err) {
        res.status(500).json({ error: "File upload error", details: err.message });
        return;
      }
      const { title, description, questions, status } = req.body;
      console.log("Received update data for surveyId:", req.params.id, JSON.stringify(req.body, null, 2));
      if (!title || !description || !questions || !Array.isArray(questions)) {
        res.status(400).json({ error: "Missing required fields: title, description, or questions" });
        return;
      }
      // Process images and set URLs
      await processImages(questions, req.files as Express.Multer.File[]);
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
    });
  } catch (error: any) {
    console.error("Error updating survey:", error);
    res.status(500).json({ error: "Failed to update survey", details: error.message });
  }
};

// The other functions (getSurvey, getAllSurveys, deleteSurvey, getSurveyResponses, getSurveyStats) remain unchanged.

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
