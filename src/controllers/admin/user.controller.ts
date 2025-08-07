import createHttpError from 'http-errors';
import asyncWrapper from '../../helpers/async-wrapper';
import userService from '../../services/user.service';
import createResponse from '../../utils/create-response';
import { TypedRequestBody } from 'zod-express-middleware';
import { InviteUserSchema } from '../../validations/admin/user.validation';

const getUsers = asyncWrapper(async (req, res, next) => {
  const { search, status, user_type, page } = req.query;

  const paginatedUsers = await userService.getUsers({
    search: search as string,
    status: status as string[],
    userType: user_type as string[],
    page: Number(page) || 1
  });

  const response = createResponse({
    customFields: paginatedUsers
  });

  res.json(response);
});

const inviteUser = asyncWrapper(
  async (req: TypedRequestBody<typeof InviteUserSchema>, res, next) => {
    const { email, user_type } = req.body;
    const authUserId = req.user._id as unknown as string;

    await userService.inviteUser({
      email,
      authUserId,
      userType: user_type
    });

    const response = createResponse({
      message: 'Invitation sent!'
    });

    res.json(response);
  }
);

const approveUser = asyncWrapper(async (req, res, next) => {
  const { userId } = req.params;
  const authUserId = req.user._id as unknown as string;

  const user = await userService.getUserById(userId);
  if (!user) throw createHttpError.NotFound();
  if (!user.email_verified_at)
    throw createHttpError.BadRequest('User email is not yet verified.');

  await userService.approveUser({ userId, authUserId });

  const response = createResponse({ message: 'User approved.' });

  res.json(response);
});

const blockUser = asyncWrapper(async (req, res, next) => {
  const { userId } = req.params;
  const authUserId = req.user._id as unknown as string;

  await userService.blockUser({ userId, authUserId });

  const response = createResponse({ message: 'User blocked.' });

  res.json(response);
});

const unblockUser = asyncWrapper(async (req, res, next) => {
  const { userId } = req.params;
  const authUserId = req.user._id as unknown as string;

  await userService.unblockUser({ userId, authUserId });

  const response = createResponse({ message: 'User unblocked.' });

  res.json(response);
});

const archiveUser = asyncWrapper(async (req, res, next) => {
  const { userId } = req.params;
  const authUserId = req.user._id as unknown as string;

  await userService.archiveUser({ userId, authUserId });

  const response = createResponse({
    message: 'User archived.'
  });

  res.json(response);
});

export default {
  getUsers,
  inviteUser,
  approveUser,
  blockUser,
  unblockUser,
  archiveUser
};
