import { Request, Response } from 'express';
import Survey from '../models/survey';
import Question from '../models/question';
import Option from '../models/option';
import { IOption } from '../models/option';

interface LongAnswerBody {
  answer: string;
}

interface MultiChoiceBody {
  surveyId: string;
  selectedOptions: string[];
  followUpResponses: { [key: string]: string };
}

interface StarRatingBody {
  rating: number;
}

// 🔹 Submit Long Answer
export const submitLongAnswer = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const { answer }: LongAnswerBody = req.body;

    if (!answer) {
      res.status(400).json({ message: 'Answer is required' });
      return;
    }

    const question = await Question.findOne({ _id: questionId, surveyId, type: 'LongAnswer' });
    if (!question) {
      res.status(404).json({ message: 'Question not found or not a LongAnswer type' });
      return;
    }

    res.status(201).json({
      message: 'Answer submitted successfully',
      answer: { questionId, answer, submittedAt: new Date() },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting answer', error: (error as Error).message });
  }
};

// 🔹 Submit Star Rating
export const submitStarRating = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, questionId } = req.params;
    const { rating }: StarRatingBody = req.body;

    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating must be a number between 1 and 5.' });
      return;
    }

    const question = await Question.findOne({ _id: questionId, surveyId, type: 'StarRating' });
    if (!question) {
      res.status(404).json({ message: 'Question not found or not a StarRating type.' });
      return;
    }

    let option = await Option.findOne({ questionId });

    if (!option) {
      option = new Option({
        questionId,
        input: [],
        min: 1,
        max: 5,
        rating,
        selected: true,
        followUpResponse: '',
        isCustom: false,
      });
    } else {
      option.rating = rating;
      option.selected = true;
    }

    await option.save();

    res.status(201).json({
      message: 'Star rating submitted successfully',
      rating,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting star rating', error: (error as Error).message });
  }
};

// 🔹 Multiple Choice Answer with Follow-Up
export const createSurveyResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, selectedOptions, followUpResponses }: MultiChoiceBody = req.body;

    if (!surveyId || !selectedOptions || !followUpResponses) {
      res.status(400).json({ message: 'Missing required fields.' });
      return;
    }

    if (!Array.isArray(selectedOptions) || selectedOptions.length === 0) {
      res.status(400).json({ message: 'Select at least one option.' });
      return;
    }

    if (typeof followUpResponses !== 'object' || followUpResponses === null) {
      res.status(400).json({ message: 'Invalid follow-up responses format.' });
      return;
    }

    for (const option of selectedOptions) {
      if (!followUpResponses[option] || followUpResponses[option].trim() === '') {
        res.status(400).json({ message: `Feedback missing or empty for "${option}".` });
        return;
      }
    }

    const survey = await Survey.findById(surveyId);
    if (!survey) {
      res.status(404).json({ message: 'Survey not found' });
      return;
    }

    let question = await Question.findOne({ surveyId, type: 'MultipleChoiceOne' });
    if (!question) {
      question = new Question({
        surveyId,
        text: 'Which Vehicle(s) Did You Purchase?',
        type: 'MultipleChoiceOne',
        required: false,
      });
      await question.save();
    }

    const predefinedOptions = [
      'Maruti Swift',
      'Hyundai Creta',
      'Tata Punch',
      'Mahindra Scorpio',
      'Honda City',
    ];

    if (!question.options.length) {
      const optionDocs = predefinedOptions.map((vehicle) => ({
        questionId: question._id,
        input: [{ label: vehicle, value: vehicle.toLowerCase().replace(/\s+/g, '_') }],
        min: 1,
        max: 1,
        isCustom: false,
        selected: false,
        followUpResponse: '',
      }));

      const savedOptions = await Option.insertMany(optionDocs);
      question.options = savedOptions.map((opt: IOption) => opt._id);
      await question.save();
    }

    for (const optionText of selectedOptions) {
      let option: IOption | null = await Option.findOne({
        questionId: question._id,
        'input.label': optionText,
      });

      if (!option) {
        option = new Option({
          questionId: question._id,
          input: [{ label: optionText, value: optionText.toLowerCase().replace(/\s+/g, '_') }],
          min: 1,
          max: 1,
          isCustom: true,
          selected: true,
          followUpResponse: followUpResponses[optionText],
        });
      } else {
        option.selected = true;
        option.followUpResponse = followUpResponses[optionText];
      }

      await option.save();

      if (!question.options.includes(option._id)) {
        question.options.push(option._id);
        await question.save();
      }
    }

    res.status(201).json({
      message: 'Survey submitted successfully!',
      question: await question.populate('options'),
    });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting survey.', error: (error as Error).message });
  }
};

// 🔹 Get Survey Responses
export const getSurveyResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { email } = req.query as { email: string };

    const questions = await Question.find({ surveyId, type: 'MultipleChoiceOne' }).populate<{ options: IOption[] }>('options');
    if (!questions || questions.length === 0) {
      res.status(404).json({ message: 'No responses found.' });
      return;
    }

    res.status(200).json(
      questions.map((q) => ({
        questionId: q._id,
        text: q.text,
        type: q.type,
        options: q.options.map((opt) => ({
          optionId: opt._id,
          input: opt.input,
          selected: opt.selected,
          followUpResponse: opt.followUpResponse,
          isCustom: opt.isCustom,
          rating: opt.rating,
        })),
      }))
    );
  } catch (error) {
    res.status(500).json({ message: 'Error fetching survey responses.', error: (error as Error).message });
  }
};
