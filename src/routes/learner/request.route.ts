import express from 'express';
import requestController from '../../controllers/learner/request.controller';

const router = express.Router();

router.post('/', requestController.createRequest);

export default router;
