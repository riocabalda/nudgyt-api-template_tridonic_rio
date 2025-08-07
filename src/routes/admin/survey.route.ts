import express from 'express';
import surveyController from '../../controllers/admin/survey.controller';
import surveyValidation from '../../validations/admin/survey.validation';

const router = express.Router();

router.get(
  '/average',
  surveyValidation.getAverageSurvey,
  surveyController.getAverageSurvey
);

router.get(
  '/',
  surveyValidation.getSurveys,
  surveyController.getSurveys
);

router.get(
  '/:id',
  surveyValidation.getSurveyById,
  surveyController.getSurveyById
);

export default router;
