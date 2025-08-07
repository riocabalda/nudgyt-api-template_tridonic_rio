import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

const approveRequest = validateRequest({
  params: z.object({
    id: z.string()
  })
});

const bulkApproveRequests = validateRequest({
  body: z.object({
    ids: z.array(z.string()).nonempty('IDs array cannot be empty')
  })
});

const denyRequest = validateRequest({
  params: z.object({
    id: z.string()
  })
});

const bulkDenyRequests = validateRequest({
  body: z.object({
    ids: z.array(z.string()).nonempty('IDs array cannot be empty')
  })
});

export default {
  approveRequest,
  bulkApproveRequests,
  denyRequest,
  bulkDenyRequests
};
