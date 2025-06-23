import { Request, Response } from 'express';
import Survey from '../models/survey'; // Note: Capital 'S' in Survey
import Question from '../models/question'; // Add this import
import { Types } from 'mongoose';

// Create Survey
export const createSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, isPublished } = req.body;

    if (!name) {
      res.status(400).json({ success: false, message: 'Name is required' });
      return;
    }

    const survey = new Survey({
      name,
      description,
      isPublished: isPublished || false,
      questions: [],
    });

    await survey.save();
    res.status(201).json({ success: true, message: 'Survey created successfully', survey });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error creating survey', error: error.message });
  }
};

// Get All Surveys
export const getAllSurveys = async (req: Request, res: Response): Promise<void> => {
  try {
    const surveys = await Survey.find().populate('questions').exec();
    res.status(200).json({ success: true, surveys });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching surveys', error: error.message });
  }
};

// Get Single Survey
export const getSurveyById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const survey = await Survey.findById(id).populate('questions').exec();

    if (!survey) {
      res.status(404).json({ success: false, message: 'Survey not found' });
      return;
    }

    res.status(200).json({ success: true, survey });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching survey', error: error.message });
  }
};

// Update Survey
export const updateSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, isPublished, questions } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const survey = await Survey.findByIdAndUpdate(
      id,
      { name, description, isPublished, questions },
      { new: true, runValidators: true }
    )
      .populate('questions')
      .exec();

    if (!survey) {
      res.status(404).json({ success: false, message: 'Survey not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Survey updated successfully', survey });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error updating survey', error: error.message });
  }
};

// Delete Survey
export const deleteSurvey = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid surveyId' });
      return;
    }

    const survey = await Survey.findByIdAndDelete(id);

    if (!survey) {
      res.status(404).json({ success: false, message: 'Survey not found' });
      return;
    }

    // Delete related questions
    await Question.deleteMany({ surveyId: id });

    res.status(200).json({ success: true, message: 'Survey deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error deleting survey', error: error.message });
  }
};