
import { Router } from 'express';
import { saveResponse, getResponsesBySurveyId } from '../controllers/respondentController';

const router = Router();

router.post('/', saveResponse);
router.get('/survey/:surveyId', getResponsesBySurveyId);

export default router;