import { Router } from 'express';
import { createSurvey, getSurveys } from '../controllers/surveyController';

const router = Router();

router.post('/', createSurvey);
router.get('/', getSurveys);

export default router;