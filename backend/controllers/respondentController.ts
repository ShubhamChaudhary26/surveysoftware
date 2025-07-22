
import { Request, Response as ExpressResponse } from 'express';
import mongoose from 'mongoose';
import multer, { StorageEngine } from 'multer';
import path from 'path';
import fs from 'fs';
import ResponseModel from '../models/response';
import Survey from '../models/Survey';

// Create base uploads directory
const baseUploadDir = path.resolve(__dirname, '..', 'Uploads');
if (!fs.existsSync(baseUploadDir)) {
  fs.mkdirSync(baseUploadDir, { recursive: true });
  console.log(`Created base upload directory: ${baseUploadDir}`);
}

// Track file counts per fieldname
interface FileCounts {
  [fieldname: string]: number;
}

// Configure multer for file uploads
const storage: StorageEngine = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    const { surveyId, respondentId } = req.body;
    if (!surveyId || !respondentId) {
      console.error('Missing surveyId or respondentId:', { surveyId, respondentId });
      return cb(new Error('Missing surveyId or respondentId'), '');
    }
    try {
      cb(null, baseUploadDir);
    } catch (error) {
      console.error('Error accessing upload directory:', error);
      cb(error as Error, '');
    }
  },
  filename: async (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const { surveyId, respondentId } = req.body;
    if (!surveyId || !respondentId) {
      console.error('Missing surveyId or respondentId for filename:', { surveyId, respondentId });
      return cb(new Error('Missing surveyId or respondentId'), '');
    }
    try {
      if (!req.fileCounts) {
        req.fileCounts = {} as FileCounts;
      }
      if (!req.fileCounts[file.fieldname]) {
        req.fileCounts[file.fieldname] = 0;
      }
      const existingResponses = await ResponseModel.find({ surveyId, respondentId });
      let fileCount = 0;
      existingResponses.forEach((response) => {
        const answer = response.answers.get(file.fieldname);
        if (answer) {
          if (Array.isArray(answer)) {
            fileCount += answer.length;
          } else if (answer.filename) {
            fileCount += 1;
          }
        }
      });
      fileCount += req.fileCounts[file.fieldname]++;
      const ext = path.extname(file.originalname);
      const customFilename = `${surveyId}-${respondentId}-${file.fieldname}-${fileCount}${ext}`;
      console.log(`Generated filename for ${file.fieldname}: ${customFilename}`);
      cb(null, customFilename);
    } catch (error) {
      console.error('Error generating filename:', error);
      cb(error as Error, '');
    }
  },
});

// Extend Request interface
declare global {
  namespace Express {
    interface Request {
      fileCounts?: FileCounts;
    }
  }
}

export const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const { surveyId } = req.body;
    const fieldName = file.fieldname;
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

export const saveResponse = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    console.log('Received saveResponse request:', {
      surveyId: req.body.surveyId,
      respondentId: req.body.respondentId,
      uniqueidentifier: req.body.uniqueidentifier, // Log uniqueidentifier
      answersRaw: req.body.answers,
      files: req.files
        ? (req.files as Express.Multer.File[]).map((f) => ({
            fieldname: f.fieldname,
            originalname: f.originalname,
            filename: f.filename,
            path: f.path,
            size: f.size,
          }))
        : null,
    });

    // Check MongoDB connection
    if (mongoose.connection.readyState !== 1) {
      console.error('MongoDB is not connected. Ready state:', mongoose.connection.readyState);
      throw new Error('Database connection is not established');
    }

    const { surveyId, respondentId, uniqueidentifier, answers: answersRaw } = req.body;
    if (!surveyId || !respondentId || uniqueidentifier === undefined) {
      console.error('Missing surveyId, respondentId, or uniqueidentifier:', { surveyId, respondentId, uniqueidentifier });
      res.status(400).json({ error: 'Missing surveyId, respondentId, or uniqueidentifier' });
      return;
    }

    // Validate uniqueidentifier
    const uniqueIdNumber = parseInt(uniqueidentifier, 10);
    if (isNaN(uniqueIdNumber) || uniqueIdNumber < 1) {
      console.error('Invalid uniqueidentifier:', uniqueidentifier);
      res.status(400).json({ error: 'Invalid uniqueidentifier. Must be a positive number.' });
      return;
    }

    // Validate survey
    const survey = await Survey.findOne({ surveyId });
    if (!survey) {
      console.error('Survey not found for surveyId:', surveyId);
      res.status(404).json({ error: `Survey not found for surveyId: ${surveyId}` });
      return;
    }

    // Parse answers
    let answers: { [key: string]: any } = {};
    if (answersRaw) {
      try {
        console.log('Raw answers string:', answersRaw);
        answers = JSON.parse(answersRaw);
        console.log('Parsed answers:', JSON.stringify(answers, null, 2));
      } catch (error: any) {
        console.error('Error parsing answers:', error.message);
        res.status(400).json({ error: 'Invalid answers format', details: error.message });
        return;
      }
    }

    // Handle file uploads
    const files = req.files as Express.Multer.File[] | undefined;
    if (files && Array.isArray(files)) {
      files.forEach((file) => {
        const question = survey.questions.find((q: any) => q.name === file.fieldname);
        if (!question) {
          console.warn(`Question not found for file field: ${file.fieldname}`);
          return;
        }
        answers[file.fieldname] = {
          filename: file.filename,
          url: `/Uploads/${file.filename}`,
        };
        console.log(`File metadata for ${file.fieldname}:`, answers[file.fieldname]);
      });
    }

    // Validate answers
    if (Object.keys(answers).length === 0) {
      console.error('No valid answers or files provided');
      res.status(400).json({ error: 'No answers or files provided. At least one answer is required.' });
      return;
    }

    // Save or update response
    console.log('Saving response with answers:', JSON.stringify(answers, null, 2));
    const response = await ResponseModel.findOneAndUpdate(
      { surveyId, uniqueidentifier: uniqueIdNumber }, // Find by surveyId and uniqueidentifier
      {
        surveyId,
        respondentId,
        uniqueidentifier: uniqueIdNumber,
        answers,
        status: 'completed',
        submittedAt: new Date(),
      },
      { upsert: true, new: true } // Upsert: create if not exists, update if exists
    );

    console.log('Response saved successfully:', response.toObject());

    // Update survey status
    if (survey.status === 'published' || survey.status === 'active') {
      await Survey.findOneAndUpdate(
        { surveyId },
        { status: 'responses', updatedAt: new Date() }
      );
      console.log(`Updated survey ${surveyId} status to 'responses'`);
    }

    res.status(201).json({ message: 'Response saved successfully', response });
  } catch (err: any) {
    console.error('Error saving response:', {
      message: err.message,
      stack: err.stack,
      code: err.code,
      name: err.name,
      body: req.body,
      files: req.files
        ? (req.files as Express.Multer.File[]).map((f) => ({
            fieldname: f.fieldname,
            originalname: f.originalname,
            filename: f.filename,
            path: f.path,
            size: f.size,
          }))
        : null,
    });

    if (err.name === 'ValidationError') {
      res.status(400).json({ error: 'Validation failed', details: err.errors });
    } else if (err.name === 'MongoServerError' && err.code === 11000) {
      res.status(409).json({ error: 'Duplicate response detected for this respondent index', details: err.message });
    } else {
      res.status(500).json({ error: 'Failed to save response', details: err.message });
    }
  }
};

export const getSurveyResponses = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { respondent } = req.query; // Extract respondent index
    console.log('Fetching responses for surveyId:', surveyId, 'with respondent:', respondent);

    // Build query
    const query = { surveyId, status: 'completed' };

    if (respondent) {
      // Validate respondent index
      const respondentIndex = parseInt(respondent as string, 10);
      if (isNaN(respondentIndex) || respondentIndex < 1) {
        console.error('Invalid respondent index:', respondent);
        res.status(400).json({ error: 'Invalid respondent index. Must be a positive number.' });
        return;
      }

      // Fetch responses, sort by submittedAt, and get the one at the specified index
      const responses = await ResponseModel.find(query)
        .sort({ submittedAt: 1 }) // Sort by submission time (ascending)
        .lean()
        .skip(respondentIndex - 1) // Skip to the desired index (0-based)
        .limit(1); // Get only one response

      console.log(`Fetched ${responses.length} response(s) for survey ${surveyId} at index ${respondentIndex}`);

      if (responses.length === 0) {
        console.warn(`No response found for surveyId: ${surveyId} at respondent index: ${respondentIndex}`);
        res.status(404).json({ error: `No response found for respondent index: ${respondentIndex}` });
        return;
      }

      res.status(200).json({ data: responses[0] }); // Return single response
    } else {
      // Fetch all responses if no respondent index is provided
      const responses = await ResponseModel.find(query).lean();
      console.log(`Fetched ${responses.length} responses for survey ${surveyId}`);

      if (responses.length === 0) {
        console.warn(`No responses found for surveyId: ${surveyId}`);
      }

      res.status(200).json({ data: responses });
    }
  } catch (error: any) {
    console.error('Error fetching survey responses:', {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ error: 'Failed to fetch responses', details: error.message });
  }
};

export const getTotalRespondents = async (surveyId?: string): Promise<number> => {
  try {
    console.log('Querying respondents with:', { surveyId, status: 'completed' });
    const query = surveyId ? { surveyId, status: 'completed' } : { status: 'completed' };
    const respondentCount = await ResponseModel.distinct('respondentId', query).then((ids) => ids.length);
    console.log(`Total unique respondents${surveyId ? ` for survey ${surveyId}` : ''}: ${respondentCount}`);
    return respondentCount;
  } catch (error: any) {
    console.error('Error counting respondents:', error.message);
    return 0;
  }
};
