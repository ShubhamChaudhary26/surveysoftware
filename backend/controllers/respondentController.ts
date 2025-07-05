
import { Request, Response as ExpressResponse } from 'express';
import mongoose from 'mongoose';
import ResponseModel from '../models/response';
import Survey from '../models/survey';

interface ResponsePayload {
  surveyId: string;
  respondentId?: string;
  answers: { [key: string]: any };
}

export const saveResponse = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    const { surveyId, respondentId, answers } = req.body as ResponsePayload;
    console.log("Received response data:", JSON.stringify({ surveyId, respondentId, answers }, null, 2));

    // Validate payload
    if (!surveyId || typeof surveyId !== 'string') {
      console.error("Invalid or missing surveyId:", surveyId);
      res.status(400).json({ error: 'Invalid or missing surveyId' });
      return;
    }
    if (!answers || typeof answers !== 'object' || Object.keys(answers).length === 0) {
      console.error("Invalid or missing answers:", answers);
      res.status(400).json({ error: 'Answers are missing or invalid' });
      return;
    }

    // Check if survey exists
    const survey = await Survey.findOne({ surveyId });
    if (!survey) {
      console.error("Survey not found for surveyId:", surveyId);
      res.status(404).json({ error: `Survey not found for surveyId: ${surveyId}` });
      return;
    }

    // Validate answers against survey questions
    const questionNames = survey.questions.map((q: any) => q.name);
    const matrixQuestionNames = survey.questions
      .filter((q: any) => q.type === 'matrix')
      .flatMap((q: any) => {
        const rows = q.rows || (q.rowsFrom ? getDynamicRows(q, answers) : []);
        const columns = q.columns || (q.columnsFrom ? getDynamicColumns(q, answers) : []);
        return q.choicesPerCell
          ? rows.flatMap((row: string) => columns.map((col: string) => `${q.name}-${row}-${col}`))
          : rows.map((row: string) => `${q.name}-${row}`);
      });
    const validKeys = [...questionNames, ...matrixQuestionNames];
    const invalidKeys = Object.keys(answers).filter(key => !validKeys.includes(key.split('-')[0]));
    if (invalidKeys.length > 0) {
      console.error("Invalid question names in answers:", invalidKeys);
      res.status(400).json({ error: `Invalid question names in answers: ${invalidKeys.join(', ')}` });
      return;
    }

    // Clean answers to remove null/undefined values
    const cleanedAnswers = Object.fromEntries(
      Object.entries(answers).filter(([_, value]) => value !== null && value !== undefined)
    );

    // Create and save response
    const response = new ResponseModel({
      surveyId,
      respondentId: respondentId || new mongoose.Types.ObjectId().toString(),
      answers: cleanedAnswers,
      submittedAt: new Date()
    });

    await response.save();
    console.log("Response saved:", JSON.stringify(response.toObject(), null, 2));
    res.status(201).json({ message: 'Responses saved successfully', response });
  } catch (err: any) {
    console.error("Error saving responses:", {
      message: err.message,
      stack: err.stack,
      body: req.body
    });
    res.status(500).json({ error: 'Failed to save responses', details: err.message });
  }
};

// Utility to get dynamic rows
const getDynamicRows = (question: any, answers: { [key: string]: any }): string[] => {
  if (question.rowsFrom) {
    const sourceAnswer = answers[question.rowsFrom];
    return Array.isArray(sourceAnswer) ? sourceAnswer.filter((item: any) => typeof item === "string") : [];
  }
  return question.rows || [];
};

// Utility to get dynamic columns
const getDynamicColumns = (question: any, answers: { [key: string]: any }): string[] => {
  if (question.columnsFrom) {
    const sourceAnswer = answers[question.columnsFrom];
    return Array.isArray(sourceAnswer) ? sourceAnswer.filter((item: any) => typeof item === "string") : [];
  }
  return question.columns || [];
};

export const getResponsesBySurveyId = async (req: Request, res: ExpressResponse): Promise<void> => {
  try {
    const { surveyId } = req.params;
    console.log("Fetching responses for surveyId:", surveyId);

    // Validate surveyId
    if (!surveyId || typeof surveyId !== 'string') {
      console.error("Invalid surveyId format:", surveyId);
      res.status(400).json({ error: 'Invalid surveyId format' });
      return;
    }

    const responses = await ResponseModel.find({ surveyId });
    if (responses.length === 0) {
      console.log("No responses found for surveyId:", surveyId);
      res.status(404).json({ error: 'No responses found for this survey' });
      return;
    }

    res.json(responses);
  } catch (err: any) {
    console.error("Error fetching responses:", {
      message: err.message,
      stack: err.stack
    });
    res.status(500).json({ error: 'Failed to fetch responses', details: err.message });
  }
};