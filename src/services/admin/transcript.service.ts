import createHttpError from 'http-errors';
import mongoose from 'mongoose';
import Transcript, {
  TranscriptCommentTypeLean
} from '../../models/transcript.model';

async function createComment(
  transcriptId: string,
  userId: string,
  text: string
) {
  let userIdObj: mongoose.Types.ObjectId;
  try {
    userIdObj = new mongoose.Types.ObjectId(userId);
  } catch {
    throw createHttpError.BadRequest();
  }

  const transcript = await Transcript.findById(transcriptId);
  if (transcript === null) throw createHttpError.NotFound();
  if (transcript.from_type !== 'user')
    throw createHttpError.BadRequest();

  transcript.comments.push({
    from_type: 'user',
    from: userIdObj,
    text
  });

  await transcript.save();
}

async function deleteComment(
  transcriptId: string,
  commentId: string,
  userId: string
) {
  const transcript = await Transcript.findById(transcriptId);
  if (transcript === null) throw createHttpError.NotFound();
  if (transcript.from_type !== 'user')
    throw createHttpError.BadRequest();

  /** In KWSH this is correctly typed as a `DocumentArray` */
  const comments =
    transcript.comments as mongoose.Types.DocumentArray<TranscriptCommentTypeLean>;

  const comment = comments.id(commentId);
  if (comment === null) throw createHttpError.NotFound();
  if (comment.from_type !== 'user') throw createHttpError.BadRequest();
  if (!comment.from?.equals(userId)) throw createHttpError.Forbidden();

  comments.pull(commentId);

  await transcript.save();
}

export default {
  createComment,
  deleteComment
};
