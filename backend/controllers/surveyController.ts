import { Request, Response } from 'express';
import Survey from '../models/survey';

interface SurveyBody {
  name: string;
  description?: string;
}

export const createSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description }: SurveyBody = req.body;
    console.log('Request body:', { name, description });
    if (!name) {
      res.status(400).json({ message: 'Name is required' });
      return;
    }
    const survey = await Survey.create({ name, description });
    res.status(201).json(survey);
  } catch (error: any) {
    console.error('Error creating survey:', error.message, error.stack);
    res.status(500).json({ message: 'Error creating survey', error: error.message || 'Unknown error' });
  }
};

export const getSurveys = async (req: Request, res: Response): Promise<void> => {
  try {
    const surveys = await Survey.find();
    console.log('Sending surveys:', surveys);
    res.status(200).json(surveys);
  } catch (error: any) {
    console.error('Error fetching surveys:', error.message, error.stack);
    res.status(500).json({ message: 'Error fetching surveys', error: error.message || 'Unknown error' });
  }
};