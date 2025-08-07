import Transcript, {
  FROM_TYPES,
  TranscriptType
} from '../models/transcript.model';

export async function populateTranscripts(
  transcripts: TranscriptType[]
) {
  return Promise.all(
    transcripts.map(async (transcript) => {
      if (transcript.from_type === FROM_TYPES.USER && transcript.from) {
        return Transcript.populate(transcript, {
          path: 'from',
          select: 'fullname email name'
        });
      }
      return transcript;
    })
  );
}

export async function populateComments(transcripts: TranscriptType[]) {
  return Promise.all(
    transcripts.map(async (transcript) => {
      const commentsWithPopulatedFrom = await Promise.all(
        transcript.comments.map(async (comment) => {
          if (comment.from_type === FROM_TYPES.USER && comment.from) {
            return Transcript.populate(comment, {
              path: 'comments.from',
              select: 'fullname email'
            });
          }
          return comment;
        })
      );

      return {
        ...transcript.toObject(),
        comments: commentsWithPopulatedFrom
      };
    })
  );
}
