import { Request, Response } from 'express';
import Option from '../models/option'; // Adjusted to capital 'O'
import Question from '../models/question'; // Adjusted to capital 'Q'
import ResponseModel from '../models/response'; // Added import for Response model
import { Types } from 'mongoose';

// Create Option
export const createOption = async (req: Request, res: Response): Promise<void> => {
  try {
    const { questionId, input, min, max } = req.body;

    if (!questionId || !input || !Array.isArray(input) || input.length === 0) {
      res.status(400).json({ success: false, message: 'Missing or invalid required fields' });
      return;
    }

    if (!Types.ObjectId.isValid(questionId)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const question = await Question.findById(questionId);
    if (!question) {
      res.status(404).json({ success: false, message: 'Question not found' });
      return;
    }

    const option = new Option({
      questionId,
      input,
      min: min || 1,
      max: max || 5,
    });

    await option.save();

    // Update question with new option
    question.options.push(option._id);
    await question.save();

    res.status(201).json({ success: true, message: 'Option created successfully', option });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error creating option', error: error.message });
  }
};

// Get All Options (by questionId)
export const getOptionsByQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { questionId } = req.params;

    if (!Types.ObjectId.isValid(questionId)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const options = await Option.find({ questionId }).exec();

    res.status(200).json({ success: true, options });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching options', error: error.message });
  }
};

// Get Single Option
export const getOptionById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid optionId' });
      return;
    }

    const option = await Option.findById(id).exec();

    if (!option) {
      res.status(404).json({ success: false, message: 'Option not found' });
      return;
    }

    res.status(200).json({ success: true, option });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error fetching option', error: error.message });
  }
};

// Update Option
export const updateOption = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { questionId, input, min, max } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid optionId' });
      return;
    }

    if (questionId && !Types.ObjectId.isValid(questionId)) {
      res.status(400).json({ success: false, message: 'Invalid questionId' });
      return;
    }

    const option = await Option.findByIdAndUpdate(
      id,
      { questionId, input, min, max },
      { new: true, runValidators: true }
    ).exec();

    if (!option) {
      res.status(404).json({ success: false, message: 'Option not found' });
      return;
    }

    res.status(200).json({ success: true, message: 'Option updated successfully', option });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error updating option', error: error.message });
  }
};

// Delete Option
export const deleteOption = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'Invalid optionId' });
      return;
    }

    const option = await Option.findByIdAndDelete(id);

    if (!option) {
      res.status(404).json({ success: false, message: 'Option not found' });
      return;
    }

    // Remove option from question
    await Question.updateOne({ _id: option.questionId }, { $pull: { options: id } });

    // Delete related responses
    await ResponseModel.deleteMany({ optionId: id });

    res.status(200).json({ success: true, message: 'Option deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Error deleting option', error: error.message });
  }
};