import express from 'express';
import settingController from '../../controllers/admin/setting.controller';
import settingValidation from '../../validations/admin/setting.validation';

const router = express.Router();

router.get('/', settingController.getSetting);
router.post('/', settingValidation.addTime, settingController.addTime);

export default router;
