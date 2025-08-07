import createHttpError from 'http-errors';
import asyncWrapper from '../helpers/async-wrapper';

export default function authorize(roles: string[]) {
  return asyncWrapper(async (req, res, next) => {
    if (!roles.includes(req.user.user_type)) {
      throw createHttpError.Unauthorized();
    }
    return next();
  });
}
