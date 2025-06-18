
import { Request, Response } from 'express';
import { Question, Option, Survey } from '../models';

export const createSurveyResponse = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId, selectedOptions, followUpResponses, email }:
      { surveyId: string; selectedOptions: string[]; followUpResponses: { [key: string]: string }; email: string } = req.body;

    if (!surveyId || !selectedOptions || !followUpResponses || !email) {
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
      if (followUpResponses[option] === undefined || followUpResponses[option] === '') {
        res.status(400).json({ message: `Feedback missing or empty for ${option}.` });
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

      const predefinedOptions = [
        'Maruti Swift',
        'Hyundai Creta',
        'Tata Punch',
        'Mahindra Scorpio',
        'Honda City',
      ];
      const optionDocs = predefinedOptions.map(text => ({
        questionId: question!._id,
        text,
        isCustom: false,
        selected: false,
      }));
      const savedOptions = await Option.insertMany(optionDocs);
      question.options = savedOptions.map((opt: any) => opt._id);
      await question.save();
    }

    for (const optionText of selectedOptions) {
      let option = await Option.findOne({ questionId: question._id, text: optionText });
      if (!option) {
        option = new Option({
          questionId: question._id,
          text: optionText,
          isCustom: true,
          selected: true,
          followUpResponse: followUpResponses[optionText],
        });
      } else {
        option.selected = true;
        option.followUpResponse = followUpResponses[optionText];
      }
      await option.save();
      // if (!question.options.includes(option._id)) {
      //   question.options.push(option._id);
      // }
    }
    await question.save();

    res.status(201).json({ message: 'Survey submitted successfully!', question: await question.populate('options') });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting survey.', error: (error as Error).message });
  }
};

export const getSurveyResponses = async (req: Request, res: Response): Promise<void> => {
  try {
    const { surveyId } = req.params;
    const { email } = req.query as { email: string };

    const questions = await Question.find({ surveyId, type: 'MultipleChoiceOne' }).populate('options');
    if (!questions || questions.length === 0) {
      res.status(404).json({ message: 'No responses found.' });
      return;
    }

    res.status(200).json(questions);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching survey responses.', error: (error as Error).message });
  }
};