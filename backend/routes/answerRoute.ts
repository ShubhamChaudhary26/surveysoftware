import { Router } from 'express';
import { submitLongAnswer, createSurveyResponse, submitStarRating, getSurveyResponses } from '../controllers/answerController';

export const router = Router();

router.post('/:surveyId/questions/:questionId/long-answer', submitLongAnswer);
router.post('/:surveyId/questions/:questionId/star-rating', submitStarRating);
router.post('/answer', createSurveyResponse);
router.get('/:surveyId/responses', getSurveyResponses);

export default router;