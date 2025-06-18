// src/routes/answerRoutes.ts
import { Router } from 'express';
import { submitLongAnswer, createSurveyResponse, getSurveyResponses } from '../controllers/answerController';

export const router = Router();

router.post('/:surveyId/questions/:questionId', submitLongAnswer);
router.post('/answer', createSurveyResponse);
router.get('/:surveyId/responses', getSurveyResponses);

export default router;