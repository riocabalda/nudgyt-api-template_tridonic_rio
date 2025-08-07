import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

const AdjustTimeSettingSchema = z.object({
  time: z.number()
});

const addTime = validateRequest({
  body: AdjustTimeSettingSchema
});

export default {
  addTime
};
