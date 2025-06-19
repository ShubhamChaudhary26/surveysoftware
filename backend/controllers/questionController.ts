import { Request, Response } from 'express';
import Survey from '../models/survey';
import Question from '../models/question';
import { IOption } from '../models/option';
import OptionModel from '../models/option';

interface QuestionBody {
  text: string;
  type: string;
  required?: boolean;
}

export const getQuestions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    console.log(`Fetching questions for surveyId: ${surveyId}`);
    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ message: 'Survey not found' });
      return;
    }
    const questions = await Question.find({ surveyId }).populate<{ options: IOption[] }>('options');
    res.status(200).json(
      questions.map((q) => ({
        questionId: q._id.toString(),
        text: q.text,
        type: q.type === 'LongAnswer' ? 'open' : q.type,
        required: q.required,
        options: q.options?.map((o) => ({
          optionId: o._id.toString(),
          input: o.input,
          min: o.min,
          max: o.max,
        })) || [],
      }))
    );
  } catch (error: any) {
    console.error('Error fetching questions:', error.message, error.stack);
    res.status(500).json({ message: 'Error fetching questions', error: error.message });
  }
};

export const createQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { text, type, required }: QuestionBody = req.body;
    console.log('Creating question for survey:', surveyId, { text, type, required });

    if (!text?.trim() || !type) {
      res.status(400).json({ message: 'Text and type are required' });
      return;
    }

    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ message: 'Survey not found' });
      return;
    }

    const mappedType = type === 'open' ? 'LongAnswer' : type;
    const question = await Question.create({
      surveyId,
      text: text.trim(),
      type: mappedType,
      required: required || false,
    });

    await Survey.findByIdAndUpdate(surveyId, { $push: { questions: question._id } });

    console.log('Created question:', question);
    res.status(201).json({
      questionId: question._id.toString(),
      text: question.text,
      type: question.type === 'LongAnswer' ? 'open' : question.type,
      required: question.required,
      options: [],
    });
  } catch (error: any) {
    console.error('Error creating question:', error.message, error.stack);
    res.status(500).json({ message: 'Error adding question', error: error.message });
  }
};