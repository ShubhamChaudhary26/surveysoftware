// src/controllers/optionController.ts
import { Request, Response } from 'express';
import Survey from '../models/Survey';
import Question from '../models/question';
import Option from '../models/option';
import { QuestionTypes } from '.././utils/constants';

interface IInputOption {
  label: string;
  value: string;
}

interface OptionBody {
  input: IInputOption[];
  min: number;
  max: number;
  email: string;
}

export const createOption = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const { input, min, max, email }: OptionBody = req.body;

    // ✅ Input validation
    if (
      !Array.isArray(input) ||
      input.length === 0 ||
      input.some(opt => typeof opt.label !== 'string' || typeof opt.value !== 'string') ||
      min === undefined ||
      max === undefined
    ) {
      res.status(400).json({ message: 'Invalid input format. Must be array of { label, value }, with min and max.' });
      return;
    }

    // ✅ Question existence check
    const question = await Question.findOne({ _id: questionId, surveyId });
    if (!question) {
      res.status(404).json({ message: 'Question not found' });
      return;
    }

    // ✅ Allowed question types
    // const allowedTypes = [
    //   'MultipleChoiceOne',
    //   'MultipleChoiceMany',
    //   'MatrixChoiceOne',
    //   'MatrixChoiceMany',
    //   'DropdownOne',
    //   'DropdownMany',
    //   'MatrixChoiceOne',
    //   'ContinuousSum'
    // ];

    if (!QuestionTypes.includes(question.type)) {
      res.status(400).json({ message: 'Options are not allowed for this question type' });
      return;
    }

    // ✅ Create and save the option
    const option = await Option.create({
      questionId,
      input,
      min,
      max
    });

    // ✅ Add option to question
    question.options.push(option._id);
    await question.save();

    // ✅ Send success response
    res.status(201).json({
      message: 'Option added successfully',
      optionId: option._id,
      input: option.input,
      min: option.min,
      max: option.max
    });

  } catch (error) {
    console.error('Error in createOption:', error);
    res.status(500).json({ message: 'Error adding option', error });
  }
};
