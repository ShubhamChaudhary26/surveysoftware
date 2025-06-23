import { Request, Response } from 'express';
import ResponseModel from '../models/response';
import Survey from '../models/survey';
import Question from '../models/question';
import Option from '../models/option';
import { Types } from 'mongoose';

// Create Response
export const createResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId, optionId, respondentId, answerText } = req.body;

    // Validate required fields
    if (!surveyId || !questionId) {
      res.status(400).json({ success: false, message: 'Missing required fields' });
      return;
    }

    // Validate IDs
    if (!Types.ObjectId.isValid(surveyId) || !Types.ObjectId.isValid(questionId) || (optionId && !Types.ObjectId.isValid(optionId))) {
      res.status(400).json({ success: false, message: 'Invalid ID(s)' });
      return;
    }

    // Check if survey exists
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ success: false, message: 'Survey not found' });
      return;
    }

    // Check if question exists and belongs to survey
    const question = await Question.findById(questionId);
    if (!question) {
      res.status(404).json({ success: false, message: 'Question not found' });
      return;
    }
    if (question.surveyId.toString() !== surveyId.toString()) {
      res.status(400).json({ success: false, message: 'Question does not belong to this survey' });
      return;
    }

    // Check if option exists and belongs to question (if provided)
    if (optionId) {
      const option = await Option.findById(optionId);
      if (!option) {
        res.status(404).json({ success: false, message: 'Option not found' });
        return;
      }
      if (option.questionId.toString() !== questionId.toString()) {
        res.status(400).json({ success: false, message: 'Option does not belong to this question' });
        return;
      }

     
      if (answerText) {
        await Option.updateOne(
          { _id: optionId, 'input.label': answerText },
          { $set: { 'input.$.isSelected': true } }
        );
      }
    }

    // Create response
    const response = new ResponseModel({
      surveyId,
      questionId,
      optionId: optionId || null,
      respondentId: respondentId || 'respondent',
      answerText: answerText || null,
    });

    await response.save();

    res.status(201).json({ success: true, message: 'Response created successfully', response });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error creating response', error: error.message });
  }
};

// Get All Responses (by surveyId or questionId)
export const getResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;

    if (surveyId && !Types.ObjectId.isValid(surveyId)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    if (questionId && !Types.ObjectId.isValid(questionId)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const query: any = {};
    if (surveyId) query.surveyId = surveyId;
    if (questionId) query.questionId = questionId;

    const responses = await ResponseModel.find(query)
      .populate('optionId')
      .exec();

    res.status(200).json({ success: true, responses });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching responses', error: error.message });
  }
};

// Get Single Response
export const getResponseById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid responseId' });
      return;
    }

    const response = await ResponseModel.findById(id)
      .populate('optionId')
      .exec();

    if (!response) {
      res.status(404).json({ success: false, message: 'Response not found' });
      return;
    }

    res.status(200).json({ success: true, response });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching response', error: error.message });
  }
};

// Update Response
export const updateResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { surveyId, questionId, optionId, respondentId, answerText } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid responseId' });
      return;
    }

    if (surveyId && !Types.ObjectId.isValid(surveyId)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    if (questionId && !Types.ObjectId.isValid(questionId)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    if (optionId && !Types.ObjectId.isValid(optionId)) {
      res.status(400).json({ success: false, message: 'Invalid optionId' });
      return;
    }

    // Check if survey and question exist
    if (surveyId) {
      const survey = await Survey.findById(surveyId);
      if (!survey) {
        res.status(404).json({ success: false, message: 'Survey not found' });
        return;
      }
    }

    if (questionId) {
      const question = await Question.findById(questionId);
      if (!question) {
        res.status(404).json({ success: false, message: 'Question not found' });
        return;
      }
      if (surveyId && question.surveyId.toString() !== surveyId.toString()) {
        res.status(400).json({ success: false, message: 'Question does not belong to this survey' });
        return;
      }
    }

    // Check if option exists and belongs to question (if provided)
    if (optionId) {
      const option = await Option.findById(optionId);
      if (!option) {
        res.status(404).json({ success: false, message: 'Option not found' });
        return;
      }
      if (questionId && option.questionId.toString() !== questionId.toString()) {
        res.status(400).json({ success: false, message: 'Option does not belong to this question' });
        return;
      }

      // Reset previous isSelected and set new one
      if (answerText) {
        await Option.updateOne(
          { _id: optionId },
          { $set: { 'input.$[].isSelected': false } }
        );
        await Option.updateOne(
          { _id: optionId, 'input.label': answerText },
          { $set: { 'input.$.isSelected': true } }
        );
      }
    }

    const response = await ResponseModel.findByIdAndUpdate(
      id,
      { surveyId, questionId, optionId, respondentId, answerText },
      { new: true, runValidators: true }
    )
      .populate('optionId')
      .exec();

    if (!response) {
      res.status(404).json({ success: false, message: 'Response not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Response updated successfully', response });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error updating response', error: error.message });
  }
};

// Delete Response
export const deleteResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid responseId' });
      return;
    }

    const response = await ResponseModel.findByIdAndDelete(id);

    if (!response) {
      res.status(404).json({ success: false, message: 'Response not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Response deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error deleting response', error: error.message });
  }
};