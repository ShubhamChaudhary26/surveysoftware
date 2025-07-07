import { Request, Response as ExpressResponse } from 'express';
import mongoose from 'mongoose';
import multer, { StorageEngine } from 'multer';
import path from 'path';
import fs from 'fs';
import ResponseModel from '../models/response';
import Survey from '../models/survey';

// Create uploads directory if it doesn't exist
const uploadDir = path.join(__dirname, '..', 'Uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure multer for file uploads
const storage: StorageEngine = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, uploadDir);
  },
  filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname)}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
});

// Save response endpoint
export const saveResponse = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    // Log incoming request
    console.log("Received request:", {
      body: req.body,
      files: req.files,
    });

    const { surveyId, respondentId } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
    let answers: { [key: string]: any } = {};

    // Parse answers from form-data
    if (req.body.answers) {
      try {
        answers = JSON.parse(req.body.answers);
        console.log("Parsed non-file answers:", answers);
      } catch (error) {
        console.error("Error parsing answers:", error);
        answers = {};
      }
    }

    // Validate surveyId
    if (!surveyId || typeof surveyId !== 'string') {
      console.error("Invalid or missing surveyId:", surveyId);
      res.status(400).json({ error: 'Invalid or missing surveyId' });
      return;
    }

    // Check if survey exists
    const survey = await Survey.findOne({ surveyId });
    if (!survey) {
      console.error("Survey not found for surveyId:", surveyId);
      res.status(404).json({ error: `Survey not found for surveyId: ${surveyId}` });
      return;
    }

    // Handle file uploads for all questions
    if (files) {
      const questionNames = survey.questions.map((q: any) => q.name);
      console.log("Available questions in survey:", questionNames);
      Object.keys(files).forEach((fieldName) => {
        const fileArray = files[fieldName];
        if (fileArray && fileArray.length > 0) {
          const file = fileArray[0]; // Handle single file per question
          const question = survey.questions.find((q: any) => q.name === fieldName && (q.allowFileUpload || q.type === 'file'));
          if (!question) {
            console.warn(`File upload not allowed or question not found for field: ${fieldName}`);
            return;
          }
          if (question.maxSize && file.size > question.maxSize) {
            console.error(`File size exceeds limit for ${fieldName}: ${file.size} > ${question.maxSize}`);
            return;
          }
          answers[fieldName] = {
            filename: file.originalname,
            url: `/Uploads/${file.filename}`,
          };
          console.log(`Added file metadata for ${fieldName}:`, answers[fieldName]);
        }
      });
    }

    // Log final answers before saving
    console.log("Final answers to save:", answers);

    // Allow submission if answers or files are present
    if (Object.keys(answers).length === 0) {
      console.error("No valid answers or files provided:", { answers, files });
      res.status(400).json({ error: 'No answers or files provided' });
      return;
    }

    // Create or update response
    const response = await ResponseModel.findOneAndUpdate(
      { surveyId, respondentId: respondentId || new mongoose.Types.ObjectId().toString() },
      {
        surveyId,
        respondentId: respondentId || new mongoose.Types.ObjectId().toString(),
        answers,
        submittedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    console.log("Response saved to MongoDB:", response.toObject());
    res.status(201).json({ message: 'Responses saved successfully', response });
  } catch (err: any) {
    console.error("Error saving responses:", {
      message: err.message,
      stack: err.stack,
      body: req.body,
      files: req.files,
    });
    res.status(500).json({ error: 'Failed to save responses', details: err.message });
  }
};