import { Request, Response } from 'express';
import Question from '../models/question';
import Survey from '../models/survey';
import Option from '../models/option';
import ResponseModel from '../models/response';
import { Types } from 'mongoose';

// Create Question
export const createQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, text, type, IsRequired, options } = req.body; 

    if (!surveyId || !text || !type) {
      res.status(400).json({ success: false, message: 'Missing required fields' });
      return;
    }

    if (!Types.ObjectId.isValid(surveyId)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ success: false, message: 'Survey not found' });
      return;
    }

    const question = new Question({
      surveyId,
      text,
      type,
      IsRequired: IsRequired || false, 
      options: options || [],
    });

    await question.save();

    survey.questions.push(question._id);
    await survey.save();

    res.status(201).json({ success: true, message: 'Question created successfully', question });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error creating question', error: error.message });
  }
};

// Get All Questions (by surveyId)
export const getQuestionsBySurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;

    if (!Types.ObjectId.isValid(surveyId)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const questions = await Question.find({ surveyId })
      .populate('options')
      .exec();

    res.status(200).json({ success: true, questions });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching questions', error: error.message });
  }
};

// Get Single Question
export const getQuestionById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const question = await Question.findById(id)
      .populate('options')
      .exec();

    if (!question) {
      res.status(404).json({ success: false, message: 'Question not found' });
      return;
    }

    res.status(200).json({ success: true, question });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching question', error: error.message });
  }
};

// Update Question
export const updateQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { surveyId, text, type, IsRequired, options } = req.body; // Changed isRequired to IsRequired

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    if (surveyId && !Types.ObjectId.isValid(surveyId)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const question = await Question.findByIdAndUpdate(
      id,
      { surveyId, text, type, IsRequired, options },
      { new: true, runValidators: true }
    )
      .populate('options')
      .exec();

    if (!question) {
      res.status(404).json({ success: false, message: 'Question not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Question updated successfully', question });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error updating question', error: error.message });
  }
};

// Delete Question
export const deleteQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const question = await Question.findByIdAndDelete(id);

    if (!question) {
      res.status(404).json({ success: false, message: 'Question not found' });
      return;
    }

    await Survey.updateOne({ _id: question.surveyId }, { $pull: { questions: id } });
    await Option.deleteMany({ questionId: id });
    await ResponseModel.deleteMany({ questionId: id });

    res.status(200).json({ success: true, message: 'Question deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error deleting question', error: error.message });
  }
};