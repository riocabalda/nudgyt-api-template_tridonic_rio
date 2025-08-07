import dotenv from 'dotenv';

dotenv.config();

const mailConfig = {
  zapierHookUrl: process.env.ZAPIER_HOOK_URL || ''
};

export default mailConfig;
