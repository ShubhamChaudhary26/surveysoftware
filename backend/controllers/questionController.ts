import { Request, Response } from 'express';
import Question from '../models/Question';

export const createQuestion = async (req: Request, res: Response) => {
  try {
    const newQuestion = new Question({ text: req.body.text });
    await newQuestion.save();
    res.status(201).json(newQuestion);
  } catch (err) {
    res.status(500).json({ message: 'Error creating question' });
  }
};

export const getQuestions = async (_req: Request, res: Response) => {
  try {
    const questions = await Question.find();
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching questions' });
  }
};

export const deleteQuestion = async (req: Request, res: Response) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ message: 'Question deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Error deleting question' });
  }
};

export const updateQuestion = async (req: Request, res: Response) => {
  try {
    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      { text: req.body.text },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Error updating question' });
  }
};
