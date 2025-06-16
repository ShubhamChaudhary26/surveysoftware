import { Request, Response } from 'express';
import MultiChoice from '../models/MultiChoise';

export const createSurveyResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, selectedOptions, followUpResponses } = req.body;

    // Validate input
    if (!surveyId || !selectedOptions || !followUpResponses) {
      res.status(400).json({ message: 'Missing required fields.' });
      return;
    }
    if (!Array.isArray(selectedOptions) || selectedOptions.length === 0) {
      res.status(400).json({ message: 'Select at least one vehicle.' });
      return;
    }
    for (const option of selectedOptions) {
      if (!followUpResponses[option]) {
        res.status(400).json({ message: `Feedback missing for ${option}.` });
        return;
      }
    }

    // Save to database
    const survey = new MultiChoice({
      surveyId,
      selectedOptions,
      followUpResponses,
    });
    await survey.save();

    res.status(201).json({ message: 'Survey submitted successfully!', survey });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error submitting survey.' });
  }
};

export const getSurveyResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const surveys = await MultiChoice.find({ surveyId: req.params.surveyId });
    if (!surveys.length) {
      res.status(404).json({ message: 'No responses found.' });
      return;
    }
    res.status(200).json(surveys);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Error fetching survey responses.' });
  }
};