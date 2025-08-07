import { escapeRegExp } from 'lodash';
import messages from '../../constants/response-messages';
import RequestModel from '../../models/request.model';
import createHttpError from 'http-errors';
import settingService from './setting.service';
import User from '../../models/user.model';
import { startSession, Types } from 'mongoose';
import Setting from '../../models/setting.model';
import { io } from '../../app';
import frontendConfig from '../../config/frontend.config';
import mailService from '../mail.service';

async function getRequests({
  search,
  page = 1,
  limit = 20,
  isRead = true
}: {
  search?: string;
  page?: number;
  limit?: number;
  isRead?: boolean;
} = {}) {
  const matchStage: Record<string, any> = {
    denied_at: null,
    approved_at: null,
    is_read: isRead
  };

  if (search) {
    const escapedSearchString = escapeRegExp(search);
    const searchRegex = new RegExp(escapedSearchString, 'i');
    matchStage['$or'] = [
      { 'creator.fullname': { $regex: searchRegex } },
      { 'creator.email': { $regex: searchRegex } }
    ];
  }

  const aggregationPipeline: any[] = [
    {
      $lookup: {
        from: 'users',
        localField: 'creator',
        foreignField: '_id',
        as: 'creator'
      }
    },
    { $unwind: '$creator' },
    { $match: matchStage },
    { $sort: { created_at: -1 } },
    { $skip: (page - 1) * limit },
    { $limit: limit },
    {
      $project: {
        creator: {
          _id: 1,
          fullname: 1,
          email: 1
        },
        requested_time: 1,
        scenario_id: 1,
        approved_at: 1,
        denied_at: 1,
        created_at: 1,
        updated_at: 1
      }
    }
  ];

  const countPipeline: any[] = [
    {
      $lookup: {
        from: 'users',
        localField: 'creator',
        foreignField: '_id',
        as: 'creator'
      }
    },
    { $unwind: '$creator' },
    { $match: matchStage },
    {
      $group: {
        _id: null,
        count: { $sum: 1 }
      }
    }
  ];

  const data = await RequestModel.aggregate(aggregationPipeline).exec();

  const countResult = await RequestModel.aggregate(
    countPipeline
  ).exec();
  const total = countResult.length > 0 ? countResult[0].count : 0;

  const totalPages = Math.ceil(total / limit);
  const hasPrevPage = page > 1;
  const hasNextPage = page < totalPages;

  const response = {
    message: 'OK',
    data,
    total,
    limit,
    total_pages: totalPages,
    current_page: page,
    paging_counter: (page - 1) * limit + 1,
    has_prev_page: hasPrevPage,
    has_next_page: hasNextPage,
    prev_page: hasPrevPage ? page - 1 : null,
    next_page: hasNextPage ? page + 1 : null,
    from: data.length ? (page - 1) * limit + 1 : 0,
    to: data.length ? (page - 1) * limit + data.length : 0
  };

  return response;
}

async function markAllAsRead() {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequests = await RequestModel.updateMany(
      { is_read: false },
      { $set: { is_read: true } },
      { session }
    );

    if (updatedRequests.modifiedCount === 0) {
      throw createHttpError.NotFound(messages.NEW_REQUESTS_NOT_FOUND);
    }

    await session.commitTransaction();

    return updatedRequests;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function approveRequest(requestId: string, userId: string) {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequest = await RequestModel.findByIdAndUpdate(
      requestId,
      { approved_at: new Date(), approved_by: userId },
      { new: true, session }
    );

    if (!updatedRequest) {
      throw createHttpError.NotFound(messages.REQUEST_NOT_FOUND);
    }

    await settingService.deductTime(
      updatedRequest.requested_time,
      session
    );

    if (updatedRequest.creator && updatedRequest.creator._id) {
      const creator = await User.findById(updatedRequest.creator._id);
      if (creator) {
        const emailPayload = {
          to: creator.email,
          subject: 'Your Time Extension Request Has Been Approved!'
        };

        const templateData = {
          fullName: creator.fullname,
          url: `${frontendConfig.url}/sign-in`
        };

        await mailService.sendMail(
          emailPayload,
          templateData,
          'approvedRequest'
        );

        await User.findByIdAndUpdate(
          creator._id,
          {
            $inc: { total_time: updatedRequest.requested_time },
            $push: {
              time_adjustments: {
                time_change: updatedRequest.requested_time,
                type: 'add'
              }
            }
          },
          { session }
        );

        io.to(creator._id.toString()).emit('notification', {
          type: 'success',
          message: 'REQUEST_EXTENSION_GRANTED'
        });
      } else {
        console.warn('Creator user not found.');
      }
    } else {
      console.warn('Creator or Creator ID is missing in the request.');
    }

    await session.commitTransaction();

    return updatedRequest;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function bulkApproveRequests(
  requestIds: string[],
  userId: string
) {
  const session = await startSession();
  const successfulRequests: string[] = [];
  const failedRequests: string[] = [];

  try {
    session.startTransaction();

    const requests = await RequestModel.find({
      _id: { $in: requestIds }
    }).session(session);

    const totalRequestedTime = requests.reduce((sum, request) => {
      return sum + (request.requested_time || 0);
    }, 0);

    const setting = await Setting.findOne().session(session);

    if (!setting) {
      throw createHttpError.NotFound('Settings not found.');
    }

    if (setting.total_time < totalRequestedTime) {
      let accumulatedTime = 0;
      let approvableCount = 0;

      for (const request of requests) {
        if (
          accumulatedTime + request.requested_time <=
          setting.total_time
        ) {
          accumulatedTime += request.requested_time;
          approvableCount++;
        } else {
          break;
        }
      }

      throw createHttpError.BadRequest(
        `You don't have enough time to approve ${requestIds.length} requests. You can only approve ${approvableCount} based on the total time available.`
      );
    }

    for (const requestId of requestIds) {
      try {
        const updatedRequest = await RequestModel.findByIdAndUpdate(
          requestId,
          { approved_at: new Date(), approved_by: userId },
          { new: true, session }
        );

        if (!updatedRequest) {
          throw createHttpError.NotFound(
            `Request with ID ${requestId} not found.`
          );
        }

        await settingService.deductTime(
          updatedRequest.requested_time,
          session
        );

        if (updatedRequest.creator && updatedRequest.creator._id) {
          const creator = await User.findById(
            updatedRequest.creator._id
          );
          if (creator) {
            const emailPayload = {
              to: creator.email,
              subject: 'Your Time Extension Request Has Been Approved!'
            };

            const templateData = {
              fullName: creator.fullname,
              url: `${frontendConfig.url}/sign-in`
            };

            await mailService.sendMail(
              emailPayload,
              templateData,
              'approvedRequest'
            );

            await User.findByIdAndUpdate(
              new Types.ObjectId(creator._id),
              {
                $inc: { total_time: updatedRequest.requested_time },
                $push: {
                  time_adjustments: {
                    time_change: updatedRequest.requested_time,
                    type: 'add'
                  }
                }
              },
              { session }
            );

            io.to(creator._id.toString()).emit('notification', {
              type: 'success',
              message: 'REQUEST_EXTENSION_GRANTED'
            });
          } else {
            console.warn(
              `Request with ID ${requestId} has no creator or creator ID.`
            );
          }
        }

        successfulRequests.push(requestId);
      } catch (error) {
        await session.abortTransaction();
        failedRequests.push(requestId);
        console.error(
          `Failed to process request with ID ${requestId}:`,
          error
        );
      }
    }

    await session.commitTransaction();

    return {
      successfulRequests,
      failedRequests
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function denyRequest(requestId: string, userId: string) {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequest = await RequestModel.findByIdAndUpdate(
      requestId,
      { denied_at: new Date(), denied_by: userId },
      { new: true, session }
    );

    if (!updatedRequest) {
      throw createHttpError.NotFound(messages.REQUEST_NOT_FOUND);
    }

    if (updatedRequest.creator && updatedRequest.creator._id) {
      const creator = await User.findById(updatedRequest.creator._id);
      if (creator) {
        const emailPayload = {
          to: creator.email,
          subject: 'Time Extension Request Denied'
        };

        const templateData = {
          fullName: creator.fullname,
          url: `${frontendConfig.url}/sign-in`
        };

        await mailService.sendMail(
          emailPayload,
          templateData,
          'deniedRequest'
        );

        io.to(creator._id.toString()).emit('notification', {
          type: 'info',
          message: 'REQUEST_EXTENSION_DENIED'
        });
      } else {
        console.warn('Creator user not found.');
      }
    } else {
      console.warn('Creator or Creator ID is missing in the request.');
    }

    await session.commitTransaction();

    return updatedRequest;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function undoDenyRequest(requestId: string) {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequest = await RequestModel.findByIdAndUpdate(
      requestId,
      { denied_at: null, denied_by: null },
      { new: true, session }
    );

    if (!updatedRequest) {
      throw createHttpError.NotFound(messages.REQUEST_NOT_FOUND);
    }

    await session.commitTransaction();

    return updatedRequest;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function bulkDenyRequests(requestIds: string[], userId: string) {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequests = await RequestModel.updateMany(
      { _id: { $in: requestIds } },
      { $set: { denied_at: new Date(), denied_by: userId } },
      { session }
    );

    if (updatedRequests.modifiedCount === 0) {
      throw createHttpError.NotFound(messages.REQUESTS_NOT_FOUND);
    }

    const requests = await RequestModel.find({
      _id: { $in: requestIds }
    }).session(session);

    for (const request of requests) {
      if (request.creator && request.creator._id) {
        const creator = await User.findById(request.creator._id);
        if (creator) {
          const emailPayload = {
            to: creator.email,
            subject: 'Time Extension Request Denied'
          };

          const templateData = {
            fullName: creator.fullname,
            url: `${frontendConfig.url}/sign-in`
          };

          await mailService.sendMail(
            emailPayload,
            templateData,
            'deniedRequest'
          );

          // Emit socket notification
          io.to(creator._id.toString()).emit('notification', {
            type: 'info',
            message: 'REQUEST_EXTENSION_DENIED'
          });
        } else {
          console.warn(
            `Creator user not found for request ID ${request._id}`
          );
        }
      } else {
        console.warn(
          `Request with ID ${request._id} has no creator or creator ID.`
        );
      }
    }

    await session.commitTransaction();

    return updatedRequests;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

async function bulkUndoDenyRequests(requestIds: string[]) {
  const session = await startSession();

  try {
    session.startTransaction();

    const updatedRequests = await RequestModel.updateMany(
      { _id: { $in: requestIds } },
      { $set: { denied_at: null, denied_by: null } },
      { session }
    );

    if (updatedRequests.modifiedCount === 0) {
      throw createHttpError.NotFound(messages.REQUESTS_NOT_FOUND);
    }

    await session.commitTransaction();

    return updatedRequests;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}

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
