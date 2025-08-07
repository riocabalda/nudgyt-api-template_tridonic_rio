import createHttpError from 'http-errors';
import { escapeRegExp } from 'lodash';
import z from 'zod';
import frontendConfig from '../config/frontend.config';
import messages from '../constants/response-messages';
import roles from '../constants/roles';
import User from '../models/user.model';
import dayjsUTCDate from '../utils/dayjs-utc-date';
import { generateLogDetails } from '../utils/generate-log-details';
import { withFromAndTo } from '../utils/with-from-to';
import { InvitationTokenSchema } from '../validations/auth.validation';
import encryptionService from './encryption.service';
import logService from './log.service';
import mailService from './mail.service';

async function getUsers({
  search,
  status,
  userType,
  page = 1,
  limit = 20
}: {
  search?: string;
  status?: string[];
  userType?: string[];
  page?: number;
  limit?: number;
} = {}) {
  let query = {};
  const andQueries = [];

  // Exclude Super Admin
  andQueries.push({ user_type: { $ne: roles.SUPER_ADMIN } });

  // Keep only non-deleted users
  andQueries.push({ deleted_at: null });

  if (search) {
    const escapedSearchString = escapeRegExp(search);
    const searchRegex = new RegExp(escapedSearchString, 'i');
    andQueries.push({
      $or: [
        { fullname: { $regex: searchRegex } },
        { email: { $regex: searchRegex } }
      ]
    });
  }

  if (status && status.length) {
    const statusQuery: { $or: any[] } = { $or: [] };

    if (status.includes('ARCHIVED')) {
      statusQuery.$or.push({
        archived_at: { $exists: true, $ne: null }
      });
    }
    if (status.includes('BLOCKED')) {
      statusQuery.$or.push({
        blocked_at: { $exists: true, $ne: null }
      });
    }
    if (status.includes('APPROVED')) {
      statusQuery.$or.push({
        approved_at: { $exists: true, $ne: null }
      });
    }
    if (status.includes('VERIFIED')) {
      statusQuery.$or.push({
        email_verified_at: { $exists: true, $ne: null }
      });
    }
    if (status.includes('UNVERIFIED')) {
      statusQuery.$or.push({
        email_verified_at: null
      });
    }
    andQueries.push(statusQuery);
  }

  if (userType && userType.length) {
    andQueries.push({
      user_type: { $in: userType }
    });
  }

  if (andQueries.length) {
    query = { $and: andQueries };
  }

  let paginatedUsers = await User.paginate(query, {
    select: '-password -verification_token',
    lean: true,
    leanWithId: false,
    page,
    limit
  });

  paginatedUsers = withFromAndTo(paginatedUsers);

  return paginatedUsers;
}

async function getUserById(userId: string) {
  const user = await User.findById(userId);
  return user;
}

async function approveUser({
  userId,
  authUserId
}: {
  userId: string;
  authUserId: string;
}) {
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { approved_at: dayjsUTCDate() },
    {
      new: true
    }
  );

  if (!updatedUser) throw createHttpError.NotFound();

  let message1 = '';
  let message2 = '';

  switch (updatedUser.user_type) {
    case roles.ADMIN:
      message1 =
        "We're thrilled to inform you that your admin account for the Tridonic AI Simulation platform has been successfully approved and you now have full access to the AI Simulation Platform.";
      message2 =
        'Thank you for being a valuable part of our admin team.';
      break;
    case roles.TRAINER:
      message1 =
        "We're thrilled to inform you that your trainer account for the Tridonic AI Simulation platform has been successfully approved and you now have full access to the system!";
      message2 =
        'Thank you for joining us in our mission to inspire and educate.';
      break;
  }

  const url = `${frontendConfig.url}/sign-in`;

  const emailPayload = {
    to: updatedUser.email,
    subject: `Your Tridonic ${updatedUser.user_type} Account is Approved!`
  };

  const templateData = {
    url,
    customMsg1: message1,
    customMsg2: message2,
    fullName: updatedUser.fullname
  };

  mailService.sendMail(
    emailPayload,
    templateData,
    'approveMessage',
    true
  );

  await logService.createLog({
    user_id: authUserId,
    model: User.modelName,
    action: 'Approved User',
    details: generateLogDetails({
      model: User.modelName,
      payload: userId,
      action: 'approved'
    })
  });
}

async function blockUser({
  userId,
  authUserId
}: {
  userId: string;
  authUserId: string;
}) {
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { blocked_at: dayjsUTCDate() },
    {
      new: true
    }
  );

  if (!updatedUser) throw createHttpError.NotFound();

  await logService.createLog({
    user_id: authUserId,
    model: User.modelName,
    action: 'Blocked User',
    details: generateLogDetails({
      model: User.modelName,
      payload: userId,
      action: 'blocked'
    })
  });
}

async function unblockUser({
  userId,
  authUserId
}: {
  userId: string;
  authUserId: string;
}) {
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { blocked_at: null },
    {
      new: true
    }
  );

  if (!updatedUser) throw createHttpError.NotFound();

  await logService.createLog({
    user_id: authUserId,
    model: User.modelName,
    action: 'Unblocked User',
    details: generateLogDetails({
      model: User.modelName,
      payload: userId,
      action: 'unblocked'
    })
  });
}

async function archiveUser({
  userId,
  authUserId
}: {
  userId: string;
  authUserId: string;
}) {
  const archivedUser = await User.findByIdAndUpdate(
    userId,
    { archived_at: dayjsUTCDate() },
    { new: true }
  );
  if (!archivedUser) throw createHttpError.NotFound();

  await logService.createLog({
    user_id: authUserId,
    model: User.modelName,
    action: 'Archived User',
    details: generateLogDetails({
      model: User.modelName,
      payload: userId,
      action: 'archived'
    })
  });

  return archivedUser;
}

async function inviteUser({
  email,
  userType,
  authUserId
}: {
  email: string;
  userType: string;
  authUserId: string;
}) {
  // Check if email is already taken
  const escapedEmail = escapeRegExp(email);
  const isEmailTaken = await User.findOne({
    email: { $regex: new RegExp(escapedEmail, 'i') },
    is_guest: false,
    archived_at: null
  });

  if (isEmailTaken)
    throw createHttpError.UnprocessableEntity(messages.EMAIL_TAKEN);

  // Generate invitation token
  const tokenPayload: z.infer<typeof InvitationTokenSchema> = {
    email,
    user_type: userType
  };
  const token = encryptionService.generateToken({
    payload: tokenPayload,
    expiresIn: 36 * 60 * 60 // 36 hours
  });

  // Send invitation link to email
  const invitationUrl = new URL('/sign-up', frontendConfig.url);
  invitationUrl.searchParams.set('email', email);
  invitationUrl.searchParams.set('user_type', userType);
  invitationUrl.searchParams.set('invitation_token', token);

  const invitationLink = invitationUrl.toString();

  let subject = '';
  let template = '';

  switch (userType) {
    case roles.ADMIN:
      subject = 'Start Using Your Tridonic Account Today!';
      template = 'adminRegistration';
      break;
    case roles.LEARNER:
      subject = 'Tridonic: Learner Sign Up Invitation';
      template = 'learnerRegistration';
      break;
    default:
      break;
  }

  const emailPayload = {
    to: email,
    subject
  };

  const templateData = {
    fullName: email,
    url: invitationLink
  };

  await mailService.sendMail(emailPayload, templateData, template);

  await logService.createLog({
    user_id: authUserId,
    model: User.modelName,
    action: 'Invited User',
    details: generateLogDetails({
      model: User.modelName,
      payload: email,
      action: 'invited',
      type: 'email'
    })
  });
}

export default {
  getUsers,
  getUserById,
  approveUser,
  blockUser,
  unblockUser,
  archiveUser,
  inviteUser
};
