import { Request, Response as ExpressResponse } from "express";
import mongoose from "mongoose";
import multer, { StorageEngine } from "multer";
import path from "path";
import fs from "fs";
import ResponseModel from "../models/response";
import Survey from "../models/survey";

// Create base uploads directory if it doesn't exist
const baseUploadDir = path.join(__dirname, "..", "Uploads");
if (!fs.existsSync(baseUploadDir)) {
  fs.mkdirSync(baseUploadDir, { recursive: true });
  console.log(`Created base upload directory: ${baseUploadDir}`);
}

// Track file counts per fieldname for the current request
interface FileCounts {
  [fieldname: string]: number;
}

// Configure multer for file uploads
const storage: StorageEngine = multer.diskStorage({
  destination: (req: Request, file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    const { surveyId, respondentId } = req.body;
    if (!surveyId || !respondentId) {
      console.error("Missing surveyId or respondentId:", { surveyId, respondentId });
      return cb(new Error("Missing surveyId or respondentId"), "");
    }

    try {
      cb(null, baseUploadDir);
    } catch (error) {
      console.error("Error accessing upload directory:", error);
      cb(error as Error, "");
    }
  },
  filename: async (req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const { surveyId, respondentId } = req.body;
    if (!surveyId || !respondentId) {
      console.error("Missing surveyId or respondentId for filename:", { surveyId, respondentId });
      return cb(new Error("Missing surveyId or respondentId"), "");
    }

    try {
      // Initialize file counts for this request if not already set
      if (!req.fileCounts) {
        req.fileCounts = {} as FileCounts;
      }
      if (!req.fileCounts[file.fieldname]) {
        req.fileCounts[file.fieldname] = 0;
      }

      // Count existing files for this surveyId, respondentId, and fieldname in the database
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

      // Increment the file count for this fieldname in the current request
      fileCount += req.fileCounts[file.fieldname]++;

      // Generate filename: surveyId-respondentId-fieldname-fileCount.ext
      const ext = path.extname(file.originalname);
      const customFilename = `${surveyId}-${respondentId}-${file.fieldname}-${fileCount}${ext}`;
      console.log(`Generated filename for ${file.fieldname}: ${customFilename}`);
      cb(null, customFilename);
    } catch (error) {
      console.error("Error generating filename:", error);
      cb(error as Error, "");
    }
  },
});

// Extend Request interface to include fileCounts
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
          console.error("Survey not found for file validation:", surveyId);
          return cb(new Error("Survey not found"));
        }
        const question = survey.questions.find((q: any) => q.name === fieldName);
        if (!question || (!question.allowFileUpload && question.type !== "file")) {
          console.error("File upload not allowed or question not found for field:", fieldName);
          return cb(new Error(`File upload not allowed for question: ${fieldName}`));
        }
        if (question.accept) {
          const allowedTypes = question.accept.split(",").map((t: string) => t.trim());
          const fileMimeType = file.mimetype;
          if (!allowedTypes.includes(fileMimeType)) {
            console.error(`File type ${fileMimeType} not allowed for ${fieldName}. Allowed: ${allowedTypes}`);
            return cb(new Error(`File type ${fileMimeType} not allowed. Allowed types: ${allowedTypes.join(", ")}`));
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
        console.error("Error validating file:", error);
        cb(error);
      });
  },
});


export const saveResponse = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    console.log("🔥 saveResponse called with params:", req.params);
    console.log("🔥 saveResponse called with body:", req.body);
    
    let { surveyId, respondentId, answers: answersRaw } = req.body;
    
    // ✅ If surveyId is not in body, get it from params
    if (!surveyId) {
      surveyId = req.params.id;
    }
    
    // Original surveyId extract करें अगर unique number है
    const originalSurveyId = surveyId.includes('_') ? surveyId.split('_')[0] : surveyId;
    console.log("Original surveyId extracted:", originalSurveyId);
    
    if (!originalSurveyId || !respondentId) {
      console.error("Missing surveyId or respondentId:", { surveyId: originalSurveyId, respondentId });
      res.status(400).json({ error: "Missing surveyId or respondentId" });
      return;
    }

    // Validate survey with original surveyId
    const survey = await Survey.findOne({ surveyId: originalSurveyId });
    if (!survey) {
      console.error("Survey not found for surveyId:", originalSurveyId);
      res.status(404).json({ error: `Survey not found for surveyId: ${originalSurveyId}` });
      return;
    }

    // ✅ Parse answers - Check if already object or string
    let answers: { [key: string]: any } = {};
    if (answersRaw) {
      try {
        // Check if answersRaw is already an object
        if (typeof answersRaw === 'object' && answersRaw !== null) {
          answers = answersRaw; // ✅ Already parsed object
          console.log("Answers already parsed:", JSON.stringify(answers, null, 2));
        } else if (typeof answersRaw === 'string') {
          answers = JSON.parse(answersRaw); // Parse string
          console.log("Parsed answers from string:", JSON.stringify(answers, null, 2));
        } else {
          console.error("Invalid answers format - not object or string:", typeof answersRaw);
          res.status(400).json({ error: "Invalid answers format" });
          return;
        }
      } catch (error) {
        console.error("Error parsing answers:", error);
        res.status(400).json({ error: "Invalid answers format" });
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
      console.error("No valid answers or files provided");
      res.status(400).json({ error: "No answers or files provided" });
      return;
    }

    // Save response with original surveyId
    const response = await ResponseModel.findOneAndUpdate(
      { surveyId: originalSurveyId, respondentId },
      {
        surveyId: originalSurveyId,
        respondentId,
        answers,
        status: "completed",
        submittedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    console.log("✅ Response saved successfully:", response.toObject());
    
    // Update survey status to "completed" if it is currently "published"
    if (survey.status === "published") {
      await Survey.findOneAndUpdate(
        { surveyId: originalSurveyId },
        { status: "completed", updatedAt: new Date() }
      );
      console.log(`Updated survey ${originalSurveyId} status to 'completed'`);
    }

    res.status(201).json({ 
      message: "Response saved successfully", 
      response: response.toObject(),
      success: true 
    });
    
  } catch (err: any) {
    console.error("❌ Error saving response:", {
      message: err.message,
      stack: err.stack,
      body: req.body,
      files: req.files ? (req.files as Express.Multer.File[]).map(f => ({ fieldname: f.fieldname, originalname: f.originalname })) : null,
    });
    res.status(500).json({ 
      error: "Failed to save response", 
      details: err.message,
      success: false 
    });
  }
};



export const getSurveyResponses = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    let { surveyId } = req.params;
    
    // Original surveyId extract करें अगर unique number है
    const originalSurveyId = surveyId.includes('_') ? surveyId.split('_')[0] : surveyId;
    console.log("Fetching responses for original surveyId:", originalSurveyId);

    const responses = await ResponseModel.find({ surveyId: originalSurveyId, status: "completed" }).lean();
    console.log(`Fetched ${responses.length} responses for survey ${originalSurveyId}:`, responses);

    if (responses.length === 0) {
      console.warn(`No responses found for surveyId: ${originalSurveyId}`);
    }

    res.status(200).json({ data: responses });
  } catch (error: any) {
    console.error("Error fetching survey responses:", {
      message: error.message,
      stack: error.stack,
    });
    res.status(500).json({ error: "Failed to fetch responses", details: error.message });
  }
};

export const getTotalRespondents = async (surveyId?: string): Promise<number> => {
  try {
    console.log("Querying respondents with:", { surveyId, status: "completed" });
    const query = surveyId ? { surveyId, status: "completed" } : { status: "completed" };
    const respondentCount = await ResponseModel.distinct("respondentId", query).then(
      (ids) => ids.length
    );
    console.log(`Total unique respondents${surveyId ? ` for survey ${surveyId}` : ""}: ${respondentCount}`);
    return respondentCount;
  } catch (error: any) {
    console.error("Error counting respondents:", error.message);
    return 0;
  }
};