import { Router } from 'express';
import transcriptController from '../../controllers/admin/transcript.controller';
import transcriptValidation from '../../validations/admin/transcript.validation';

const router = Router();

router.post(
  '/comments',
  transcriptValidation.createComment,
  transcriptController.createComment
);
router.delete(
  '/comments',
  transcriptValidation.deleteComment,
  transcriptController.deleteComment
);

export default router;
