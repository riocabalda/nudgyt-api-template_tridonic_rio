import asyncWrapper from '../../helpers/async-wrapper';
import requestService from '../../services/learner/request.service';
import createResponse from '../../utils/create-response';

const createRequest = asyncWrapper(async (req, res, next) => {
  const newRequest = await requestService.createRequest(req.user.id);
  const response = createResponse({ data: newRequest });

  res.json(response);
});

export default {
  createRequest
};
