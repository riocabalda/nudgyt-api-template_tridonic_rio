import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const CreateCommentSchema = z.object({
  transcriptId: z.string(),
  text: z.string()
});
export const DeleteCommentSchema = z.object({
  transcriptId: z.string(),
  commentId: z.string()
});

const createComment = validateRequest({
  query: CreateCommentSchema
});
const deleteComment = validateRequest({
  query: DeleteCommentSchema
});

export default {
  createComment,
  deleteComment
};
