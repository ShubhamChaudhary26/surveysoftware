// controllers/optioncontroller.ts

import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Question from '../models/question';
import Option from '../models/option';
import { IOption } from '../models/option';
import { QuestionTypes } from '../utils/constants';

interface IInputOption {
  label: string;
  value: string;
}

interface OptionBody {
  input: IInputOption[];
  min?: number;
  max?: number;
}

export const createOptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const options: OptionBody[] = req.body;

    console.log("📦 Bulk Option Body:", JSON.stringify(req.body, null, 2));

    if (!Array.isArray(options) || options.length === 0) {
      res.status(400).json({ message: 'Body must be a non-empty array of options.' });
      return;
    }

    const question = await Question.findOne({ _id: questionId, surveyId });
    if (!question) {
      res.status(404).json({ message: 'Question not found.' });
      return;
    }

    if (!QuestionTypes.includes(question.type)) {
      res.status(400).json({ message: 'Options not allowed for this question type.' });
      return;
    }

    const createdOptions: IOption[] = [];

    for (const opt of options) {
      const { input, min = 1, max = 5 } = opt;

      if (
        !Array.isArray(input) ||
        input.length === 0 ||
        input.some(i => !i.label?.trim() || !i.value?.trim())
      ) {
        res.status(400).json({
          message: 'Each option must have a non-empty input array with valid label and value.',
        });
        return;
      }

      const newOption = new Option({
        questionId: new mongoose.Types.ObjectId(questionId),
        input,
        min,
        max,
      });

      await newOption.save(); // validation handled by schema
      createdOptions.push(newOption);
      question.options.push(newOption._id);
    }

    await question.save();

    res.status(201).json({
      message: `${createdOptions.length} options created successfully.`,
      options: createdOptions.map((opt) => ({
        optionId: opt._id.toString(),
        input: opt.input,
        min: opt.min,
        max: opt.max,
      })),
    });
  } catch (error: any) {
    console.error('❌ Error in createOptions:', error.message);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
