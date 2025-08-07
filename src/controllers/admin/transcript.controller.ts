import { StatusCodes } from 'http-status-codes';
import { TypedRequestQuery } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import transcriptService from '../../services/admin/transcript.service';
import {
  CreateCommentSchema,
  DeleteCommentSchema
} from '../../validations/admin/transcript.validation';

const createComment = asyncWrapper(
  async (
    req: TypedRequestQuery<typeof CreateCommentSchema>,
    res,
    next
  ) => {
    const { transcriptId, text } = req.query;

    await transcriptService.createComment(
      transcriptId,
      req.user.id,
      text
    );

    res.sendStatus(StatusCodes.CREATED);
  }
);

const deleteComment = asyncWrapper(
  async (
    req: TypedRequestQuery<typeof DeleteCommentSchema>,
    res,
    next
  ) => {
    const { transcriptId, commentId } = req.query;

    await transcriptService.deleteComment(
      transcriptId,
      commentId,
      req.user.id
    );

    res.sendStatus(StatusCodes.OK);
  }
);

export default {
  createComment,
  deleteComment
};
