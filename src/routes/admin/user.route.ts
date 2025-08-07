import express from 'express';
import userController from '../../controllers/admin/user.controller';
import userValidation from '../../validations/admin/user.validation';

const router = express.Router();

router.get('/', userController.getUsers);
router.post(
  '/invite',
  userValidation.inviteUser,
  userController.inviteUser
);
router.patch('/:userId/approve', userController.approveUser);
router.patch('/:userId/block', userController.blockUser);
router.patch('/:userId/unblock', userController.unblockUser);
router.patch(
  '/:userId/archive',
  userValidation.archiveUser,
  userController.archiveUser
);

export default router;
