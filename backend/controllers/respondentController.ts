import { Request, Response as ExpressResponse } from 'express';
import mongoose from 'mongoose';
import multer, { StorageEngine } from 'multer';
import path from 'path';
import fs from 'fs';
import ResponseModel from '../models/response';
import Survey from '../models/survey';

// Create base uploads directory if it doesn't exist
const baseUploadDir = path.join(__dirname, '..', 'Uploads');
if (!fs.existsSync(baseUploadDir)) {
  fs.mkdirSync(baseUploadDir, { recursive: true });
  console.log(`Created base upload directory: ${baseUploadDir}`);
}

// Configure multer for file uploads
const storage: StorageEngine = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    const { surveyId, respondentId } = req.body;
    if (!surveyId || !respondentId) {
      console.error('Missing surveyId or respondentId:', { surveyId, respondentId });
      return cb(new Error('Missing surveyId or respondentId'), '');
    }

    // Save files directly in Uploads/
    try {
      cb(null, baseUploadDir);
    } catch (error) {
      console.error('Error accessing upload directory:', error);
      cb(error as Error, '');
    }
  },
  filename: (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const { surveyId, respondentId } = req.body;
    const questionNumber = req.body[`questionNumber_${file.fieldname}`] || 'unknown';
    if (!surveyId || !respondentId) {
      console.error('Missing surveyId or respondentId for filename:', { surveyId, respondentId });
      return cb(new Error('Missing surveyId or respondentId'), '');
    }

    // Generate custom filename: surveyId-respondentId-questionNumber.ext
    const ext = path.extname(file.originalname);
    const customFilename = `${surveyId}-${respondentId}-${questionNumber}${ext}`;
    console.log(`Generated filename for ${file.fieldname}: ${customFilename}`);
    cb(null, customFilename);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB default limit
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const { surveyId } = req.body;
    const fieldName = file.fieldname; // e.g., 'q2'
    console.log(`Validating file for fieldName: ${fieldName}, surveyId: ${surveyId}`);

    Survey.findOne({ surveyId })
      .then((survey) => {
        if (!survey) {
          console.error('Survey not found for file validation:', surveyId);
          return cb(new Error('Survey not found'));
        }
        const question = survey.questions.find((q: any) => q.name === fieldName);
        if (!question || (!question.allowFileUpload && question.type !== 'file')) {
          console.error('File upload not allowed or question not found for field:', fieldName);
          return cb(new Error(`File upload not allowed for question: ${fieldName}`));
        }
        if (question.accept) {
          const allowedTypes = question.accept.split(',').map((t: string) => t.trim());
          const fileMimeType = file.mimetype;
          if (!allowedTypes.includes(fileMimeType)) {
            console.error(`File type ${fileMimeType} not allowed for ${fieldName}. Allowed: ${allowedTypes}`);
            return cb(new Error(`File type ${fileMimeType} not allowed. Allowed types: ${allowedTypes.join(', ')}`));
          }
        }
        if (question.maxSize && file.size > question.maxSize) {
          console.error(`File size ${file.size} exceeds limit ${question.maxSize} for ${fieldName}`);
          return cb(new Error(`File size exceeds ${question.maxSize / 1024 / 1024}MB limit`));
        }
        console.log(`File validated successfully for ${fieldName}`);
        cb(null, true);
      })
      .catch((error) => {
        console.error('Error validating file:', error);
        cb(error);
      });
  },
});

// Save response endpoint
export const saveResponse = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    console.log('Received request:', {
      body: req.body,
      files: req.files,
    });

    const { surveyId, respondentId } = req.body;
    const files = req.files as Express.Multer.File[] | undefined;
    let answers: { [key: string]: any } = {};

    // Parse non-file answers from form-data
    if (req.body.answers) {
      try {
        answers = JSON.parse(req.body.answers);
        console.log('Parsed non-file answers:', answers);
      } catch (error) {
        console.error('Error parsing answers:', error);
        answers = {};
      }
    }

    // Validate surveyId and respondentId
    if (!surveyId || !respondentId) {
      console.error('Missing surveyId or respondentId:', { surveyId, respondentId });
      res.status(400).json({ error: 'Missing surveyId or respondentId' });
      return;
    }

    // Check if survey exists
    const survey = await Survey.findOne({ surveyId });
    if (!survey) {
      console.error('Survey not found for surveyId:', surveyId);
      res.status(404).json({ error: `Survey not found for surveyId: ${surveyId}` });
      return;
    }

    // Handle file uploads
    if (files && Array.isArray(files)) {
      const questionNames = survey.questions.map((q: any) => q.name);
      console.log('Available questions in survey:', questionNames);
      files.forEach((file) => {
        const fieldName = file.fieldname; // e.g., 'q2'
        const question = survey.questions.find((q: any) => q.name === fieldName);
        if (!question) {
          console.warn(`Question not found for field: ${fieldName}`);
          return;
        }
        const questionNumber = req.body[`questionNumber_${fieldName}`] || 'unknown';
        answers[fieldName] = {
          filename: file.filename,
          url: `/Uploads/${file.filename}`, // Updated URL for single folder
        };
        console.log(`Added file metadata for ${fieldName}:`, answers[fieldName]);
      });
    } else {
      console.log('No files received in request');
    }

    // Log final answers before saving
    console.log('Final answers to save:', answers);

    // Allow submission if answers or files are present
    if (Object.keys(answers).length === 0) {
      console.error('No valid answers or files provided:', { answers, files });
      res.status(400).json({ error: 'No answers or files provided' });
      return;
    }

    // Create or update response
    const response = await ResponseModel.findOneAndUpdate(
      { surveyId, respondentId },
      {
        surveyId,
        respondentId,
        answers,
        submittedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    console.log('Response saved to MongoDB:', response.toObject());
    res.status(201).json({ message: 'Responses saved successfully', response });
  } catch (err: any) {
    console.error('Error saving responses:', {
      message: err.message,
      stack: err.stack,
      body: req.body,
      files: req.files,
    });
    res.status(500).json({ error: 'Failed to save responses', details: err.message });
  }
};