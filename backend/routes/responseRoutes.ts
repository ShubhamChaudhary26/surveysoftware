import { Router } from 'express';
import { upload, saveResponse } from '../controllers/respondentController';
// import { getResponsesBySurveyId } from '../controllers/respondentController';

const router = Router();

router.post('/', upload.any(), saveResponse);
// router.get('/:surveyId', getResponsesBySurveyId);

export default router;
