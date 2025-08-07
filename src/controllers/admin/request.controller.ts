import { lowerCase } from 'lodash';
import asyncWrapper from '../../helpers/async-wrapper';
import requestService from '../../services/admin/request.service';
import createResponse from '../../utils/create-response';

const getRequests = asyncWrapper(async (req, res, next) => {
  const { search, page, is_read } = req.query;

  const isRead =
    is_read === undefined
      ? true
      : lowerCase(is_read as string) === 'true';

  const paginatedRequests = await requestService.getRequests({
    search: search as string,
    page: Number(page) || 1,
    isRead
  });

  const response = createResponse({
    customFields: paginatedRequests
  });

  res.json(response);
});

const markAllAsRead = asyncWrapper(async (req, res, next) => {
  const updatedRequests = await requestService.markAllAsRead();

  const response = createResponse({ data: updatedRequests });

  res.json(response);
});

const approveRequest = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  const updatedRequest = await requestService.approveRequest(
    id,
    req.user.id
  );

  const response = createResponse({ data: updatedRequest });

  res.json(response);
});

const bulkApproveRequests = asyncWrapper(async (req, res, next) => {
  const { ids } = req.body;

  const updatedRequests = await requestService.bulkApproveRequests(
    ids,
    req.user.id
  );

  const response = createResponse({ data: updatedRequests });

  res.json(response);
});

const denyRequest = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  const updatedRequest = await requestService.denyRequest(
    id,
    req.user.id
  );

  const response = createResponse({ data: updatedRequest });

  res.json(response);
});

const undoDenyRequest = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  const updatedRequest = await requestService.undoDenyRequest(id);

  const response = createResponse({ data: updatedRequest });

  res.json(response);
});

const bulkDenyRequests = asyncWrapper(async (req, res, next) => {
  const { ids } = req.body;

  const updatedRequests = await requestService.bulkDenyRequests(
    ids,
    req.user.id
  );

  const response = createResponse({ data: updatedRequests });

  res.json(response);
});

const bulkUndoDenyRequests = asyncWrapper(async (req, res, next) => {
  const { ids } = req.body;

  const updatedRequests = await requestService.bulkUndoDenyRequests(
    ids
  );

  const response = createResponse({ data: updatedRequests });

  res.json(response);
});

export default {
  getRequests,
  markAllAsRead,
  approveRequest,
  bulkApproveRequests,
  denyRequest,
  undoDenyRequest,
  bulkDenyRequests,
  bulkUndoDenyRequests
};
