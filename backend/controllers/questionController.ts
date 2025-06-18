// src/controllers/questionController.ts
import { Request, Response } from 'express';
import Survey from '../models/Survey';
import Question from '../models/question';
import { IOption } from '../models/option';
import OptionModel from '../models/option';

interface QuestionBody {
  text: string;
  type: string;
  email: string;
}

export const getQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { email } = req.query as { email?: string };
    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }
    const questions = await Question.find({ surveyId }).populate<{ options: IOption[] }>('options');
    res.json(
      questions.map((q) => ({
        questionId: q._id,
        text: q.text,
        type: q.type === 'LongAnswer' ? 'open' : q.type,
        options: q.options.map((o) => ({
          optionId: o._id,
          input: o.input,
          min: o.min,
          max: o.max,
        })),
      }))
    );
  } catch (error) {
    res.status(500).json({ message: 'Error fetching questions', error });
  }
};

export const createQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { text, type, email }: QuestionBody = req.body;
    if (!text || !type || !email) {
      res.status(400).json({ message: 'Text, type, and email are required' });
      return;
    }
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ message: 'Survey not found' });
      return;
    }
    const mappedType = type === 'open' ? 'LongAnswer' : type;
    const question = await Question.create({ surveyId, text, type: mappedType });
    await Survey.findByIdAndUpdate(surveyId, { $push: { questions: question._id } });
    res.status(201).json({
      questionId: question._id,
      text: question.text,
      type: question.type === 'LongAnswer' ? 'open' : question.type,
      options: [],
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding question', error });
  }
};

export const updateQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const { text, email }: QuestionBody = req.body;
    if (!text || !email) {
      res.status(400).json({ message: 'Text and email are required' });
      return;
    }
    const question = await Question.findOneAndUpdate(
      { _id: questionId, surveyId },
      { text },
      { new: true }
    );
    if (!question) {
      res.status(404).json({ message: 'Question not found' });
      return;
    }
    res.json({
      questionId: question._id,
      text: question.text,
      type: question.type === 'LongAnswer' ? 'open' : question.type,
      options: [],
    });
  } catch (error) {
    res.status(500).json({ message: 'Error updating question', error });
  }
};

export const deleteQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const { email } = req.query as { email?: string };
    if (!email) {
      res.status(400).json({ message: 'Email is required' });
      return;
    }
    const question = await Question.findOneAndDelete({ _id: questionId, surveyId });
    if (!question) {
      res.status(404).json({ message: 'Question not found' });
      return;
    }
    await Survey.findByIdAndUpdate(surveyId, { $pull: { questions: questionId } });
    await OptionModel.deleteMany({ questionId });
    res.json({ message: 'Question deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting question', error });
  }
};