import z from 'zod';
import { validateRequest } from 'zod-express-middleware';
import messages from '../../constants/response-messages';
import roles from '../../constants/roles';

export const CreateUserSchema = z.object({
  fullname: z.string().min(2).max(50),
  email: z.string().email(),
  user_type: z.string()
});

export const InviteUserSchema = z.object({
  email: z.string().email(),
  user_type: z.string().refine(
    (val) => {
      const stringRoles: string[] = Object.values(roles);

      return stringRoles.includes(val);
    },
    { message: messages.USER_TYPE_INVALID }
  )
});

export const ArchiveUserParamsSchema = z.object({
  userId: z.string()
});
export const ArchiveUserBodySchema = z.object({
  transfer_to_user_id: z.string().optional()
});

const createUser = validateRequest({
  body: CreateUserSchema
});

const inviteUser = validateRequest({
  body: InviteUserSchema
});

const archiveUser = validateRequest({
  body: ArchiveUserBodySchema,
  params: ArchiveUserParamsSchema
});

export default {
  createUser,
  inviteUser,
  archiveUser
};
