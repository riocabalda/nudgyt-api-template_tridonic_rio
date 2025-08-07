import express from 'express';
import requestController from '../../controllers/admin/request.controller';
import requestValidation from '../../validations/admin/request.validation';

const router = express.Router();

router.get('/', requestController.getRequests);

router.patch('/read', requestController.markAllAsRead);

router.patch(
  '/approve/:id',
  requestValidation.approveRequest,
  requestController.approveRequest
);

router.patch(
  '/approve',
  requestValidation.bulkApproveRequests,
  requestController.bulkApproveRequests
);

router.patch(
  '/deny/:id',
  requestValidation.denyRequest,
  requestController.denyRequest
);

router.patch(
  '/deny',
  requestValidation.bulkDenyRequests,
  requestController.bulkDenyRequests
);

router.patch(
  '/undo-deny/:id',
  requestValidation.denyRequest,
  requestController.undoDenyRequest
);

router.patch(
  '/undo-deny',
  requestValidation.bulkDenyRequests,
  requestController.bulkUndoDenyRequests
);

export default router;
