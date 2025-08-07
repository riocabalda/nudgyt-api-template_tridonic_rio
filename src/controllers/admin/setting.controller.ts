import asyncWrapper from '../../helpers/async-wrapper';
import settingService from '../../services/admin/setting.service';
import createResponse from '../../utils/create-response';

const addTime = asyncWrapper(async (req, res, next) => {
  const { time } = req.body;

  const setting = await settingService.addTime(time);

  const response = createResponse({ data: setting });

  res.json(response);
});

const getSetting = asyncWrapper(async (req, res, next) => {
  const setting = await settingService.getSetting();

  const response = createResponse({ data: setting });

  res.json(response);
});

export default {
  addTime,
  getSetting
};
