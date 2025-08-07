import createHttpError from 'http-errors';
import { escapeRegExp } from 'lodash';
import z from 'zod';
import encryptionConfig from '../config/encryption.config';
import frontendConfig from '../config/frontend.config';
import messages from '../constants/response-messages';
import roles from '../constants/roles';
import RefreshToken from '../models/refresh-token.model';
import Setting from '../models/setting.model';
import User, { UserType } from '../models/user.model';
import dayjsUTCDate from '../utils/dayjs-utc-date';
import {
  AccessTokenSchema,
  InvitationTokenSchema,
  PasswordResetTokenSchema,
  RefreshTokenSchema,
  RegisterSchema
} from '../validations/auth.validation';
import settingService from './admin/setting.service';
import encryptionService from './encryption.service';
import mailService from './mail.service';

function sanitizeUser(user: UserType) {
  const userObj = user.toObject();
  const { password, ...userWithoutPassword } = userObj;

  return userWithoutPassword;
}

async function getActiveUserByEmail(email: string) {
  const escapedEmail = escapeRegExp(email);

  const user = await User.findOne({
    email: { $regex: new RegExp(escapedEmail, 'i') },
    archived_at: null,
    is_guest: false
  });
  return user;
}

async function loginUser(email: string, password: string) {
  const user = await getActiveUserByEmail(email);
  if (!user)
    throw createHttpError.BadRequest(messages.AUTH_INVALID_CREDENTIALS);

  if (user.blocked_at)
    throw createHttpError.Forbidden(messages.USER_BLOCKED);

  if (!user.email_verified_at)
    throw createHttpError.Forbidden(
      'Your account is not yet verified.'
    );

  if (!user.approved_at)
    throw createHttpError.Forbidden(
      'Your account is not yet approved.'
    );

  const isPasswordValid = await encryptionService.verifyHash(
    password,
    user.password
  );

  if (!isPasswordValid)
    throw createHttpError.Forbidden(messages.AUTH_INVALID_CREDENTIALS);

  await user.updateOne({ last_logged_in_at: dayjsUTCDate() });

  const userId = user.id;
  const sanitizedUser = sanitizeUser(user);

  /** Might be able to optimize using `.findOneAndUpdate()` with upsert */
  let refreshTokenDoc = await RefreshToken.findOne({ user_id: userId });
  if (refreshTokenDoc === null) {
    refreshTokenDoc = new RefreshToken({ user_id: userId });
  }

  const accessTokenPayload: z.infer<typeof AccessTokenSchema> = {
    userId
  };
  const refreshTokenPayload: z.infer<typeof RefreshTokenSchema> = {
    id: refreshTokenDoc.id
  };

  const accessToken = encryptionService.generateToken({
    payload: accessTokenPayload,
    expiresIn: encryptionConfig.accessTokenExpiration
  });
  const refreshToken = encryptionService.generateToken({
    payload: refreshTokenPayload,
    expiresIn: encryptionConfig.refreshTokenExpiration
  });

  const refreshTokenExpiry =
    encryptionService.getTokenExpiry(refreshToken);
  if (refreshTokenExpiry === null) {
    console.warn('Token has no expiry...?');

    throw createHttpError.BadRequest();
  }

  /**
   * Store refresh token as hashed
   *
   * https://stackoverflow.com/q/59511628
   */
  const refreshTokenHashed = await encryptionService.generateHashScrypt(
    refreshToken
  );
  refreshTokenDoc.tokens.push({
    token: refreshTokenHashed,
    expire_at: refreshTokenExpiry
  });

  await refreshTokenDoc.save();
  return { user: sanitizedUser, accessToken, refreshToken };
}

async function refreshAccessToken(refreshToken: string) {
  const { data: rawPayload } =
    encryptionService.verifyTokenSafely(refreshToken);
  if (!rawPayload) throw createHttpError.Unauthorized();

  const { data: payload } = RefreshTokenSchema.safeParse(rawPayload);
  if (!payload) throw createHttpError.Unauthorized();

  const { id } = payload;

  const refreshTokenDoc = await RefreshToken.findById(id);
  if (!refreshTokenDoc) throw createHttpError.Unauthorized();

  let nestedTokenId: string | null = null;
  for (const nestedToken of refreshTokenDoc.tokens) {
    const isMatch = await encryptionService.verifyHashScrypt(
      refreshToken,
      nestedToken.token
    );
    if (!isMatch) continue;

    nestedTokenId = nestedToken.id;
    break;
  }

  /** Remove ALL stored tokens if provided refresh token is not stored */
  if (nestedTokenId === null) {
    await refreshTokenDoc.updateOne({ tokens: [] });

    throw createHttpError.Unauthorized();
  }

  /** Remove current refresh token from database */
  refreshTokenDoc.tokens.pull(nestedTokenId);

  const userId = refreshTokenDoc.user_id;
  const newAccessTokenPayload: z.infer<typeof AccessTokenSchema> = {
    userId
  };
  const newRefreshTokenPayload: z.infer<typeof RefreshTokenSchema> = {
    id
  };

  const newAccessToken = encryptionService.generateToken({
    payload: newAccessTokenPayload,
    expiresIn: encryptionConfig.accessTokenExpiration
  });
  const newRefreshToken = encryptionService.generateToken({
    payload: newRefreshTokenPayload,
    expiresIn: encryptionConfig.refreshTokenExpiration
  });

  const newRefreshTokenExpiry =
    encryptionService.getTokenExpiry(newRefreshToken);
  if (newRefreshTokenExpiry === null) {
    console.warn('Token has no expiry...?');

    throw createHttpError.BadRequest();
  }

  /**
   * Store refresh token as hashed
   *
   * https://stackoverflow.com/q/59511628
   */
  const newRefreshTokenHashed =
    await encryptionService.generateHashScrypt(newRefreshToken);
  refreshTokenDoc.tokens.push({
    token: newRefreshTokenHashed,
    expire_at: newRefreshTokenExpiry
  });

  await refreshTokenDoc.save();
  return { newAccessToken, newRefreshToken };
}

async function sendAccountVerificationEmailToUser(
  user: UserType,
  isApproved?: boolean
) {
  if (!user.verification_token)
    throw createHttpError.InternalServerError(
      'Verification token is required.'
    );

  // const url = `${hostUrl}/sign-up/verify?verification-token=${user.verification_token}&user-type=${user.user_type}`;
  const url = new URL('/sign-up/verify', frontendConfig.url);
  url.searchParams.set('verification_token', user.verification_token);
  url.searchParams.set('user_type', user.user_type);
  if (isApproved) {
    url.searchParams.set('is_approved', 'true');
  }

  const isAdminOrTrainer =
    user.user_type === roles.ADMIN || user.user_type === roles.TRAINER;
  const customMsg = isAdminOrTrainer
    ? 'Upon confirmation, your account will be put under review. Once reviewed, you will receive a notification email confirming that your account is activated and ready to use.'
    : '';

  const emailPayload = {
    to: user.email,
    subject: 'Tridonic Account Verification'
  };

  const templateData = {
    url,
    customMsg,
    fullName: user.fullname
  };

  await mailService.sendMail(
    emailPayload,
    templateData,
    'userEmailVerification'
  );
}

async function registerUser(data: z.infer<typeof RegisterSchema>) {
  // Check if email is already taken
  const isEmailTaken = await User.findOne({
    email: data.email,
    is_guest: false,
    archived_at: null
  });

  if (isEmailTaken)
    throw createHttpError.UnprocessableEntity(messages.EMAIL_TAKEN);

  // Check invitation token. Registration is by-invite only so this should always be present.
  const { data: rawPayload, error: rawPayloadError } =
    encryptionService.verifyTokenSafely(data.invitation_token);
  if (rawPayloadError === 'token expired')
    throw createHttpError.UnprocessableEntity(
      'The invitation link has expired.'
    );
  if (rawPayloadError === 'token invalid')
    throw createHttpError.BadRequest('The invitation link is invalid.');
  if (!rawPayload) throw createHttpError.BadRequest();

  const { data: payload } = InvitationTokenSchema.safeParse(rawPayload);
  if (!payload) throw createHttpError.BadRequest();

  const isPayloadSameWithUserData =
    payload.email === data.email &&
    payload.user_type === data.user_type;
  if (!isPayloadSameWithUserData) throw createHttpError.BadRequest();

  const password = await encryptionService.generateHash(data.password);
  const verificationToken = await encryptionService.generateHash(
    data.email
  );
  const currentDate = dayjsUTCDate();
  const approvedAt = data.invitation_token ? currentDate : null;

  const user = await User.findOneAndUpdate(
    { email: data.email, is_guest: true },
    {
      fullname: data.fullname,
      user_type: data.user_type,
      verification_token: verificationToken,
      is_guest: false,
      password,
      approved_at: approvedAt
    },
    {
      upsert: true,
      new: true
    }
  );

  await sendAccountVerificationEmailToUser(user, !!approvedAt);
}

async function resendEmailVerification(email: string) {
  const user = await getActiveUserByEmail(email);

  if (!user) throw createHttpError.NotFound(messages.EMAIL_NOT_FOUND);

  /**
   * A verification token for the user should already exist by the time resending is possible
   * Resending renews(?) that verification token
   */
  user.verification_token = await encryptionService.generateHash(email);
  await user.save();

  await sendAccountVerificationEmailToUser(user, !!user.approved_at);
}

async function updateUserDetails(
  userId: string,
  data: Partial<UserType>
) {
  const updatedUser = await User.findByIdAndUpdate(userId, data, {
    new: true,
    select: '-password -verification_token'
  });

  if (!updatedUser) throw createHttpError.NotFound();

  return updatedUser;
}

async function verifyUserEmail(verification_token: string) {
  const user = await User.findOne({ verification_token });
  const setting = await Setting.findOne();

  if (!user)
    throw createHttpError.BadRequest(
      'Your verification link is invalid or expired. Please request a new one.'
    );

  if (user.email_verified_at)
    throw createHttpError.BadRequest('Account is already verified.');

  const MINUTES = 60;
  const SECONDS = 60;
  const MILLISECONDS = 1000;

  const DEFAULT_USER_TIME_MS = MINUTES * SECONDS * MILLISECONDS;

  if (
    user.user_type === roles.LEARNER &&
    setting &&
    setting.total_time < DEFAULT_USER_TIME_MS
  ) {
    throw createHttpError.BadRequest('Not enough time.');
  }

  const currentDate = dayjsUTCDate();

  const update: {
    email_verified_at: string;
    total_time?: number;
    approved_at?: string;
  } = {
    email_verified_at: currentDate
  };

  if (user.user_type === roles.LEARNER) {
    update.approved_at = currentDate;
    update.total_time = DEFAULT_USER_TIME_MS;

    await settingService.deductTime(DEFAULT_USER_TIME_MS);
  }

  await User.findByIdAndUpdate(user._id, update);
}

async function forgotPassword(email: string) {
  const user = await getActiveUserByEmail(email);
  if (!user) throw createHttpError.NotFound(messages.EMAIL_NOT_FOUND);

  const tokenPayload: z.infer<typeof PasswordResetTokenSchema> = {
    email
  };
  const token = encryptionService.generateToken({
    payload: tokenPayload
  });

  // const url = `${hostUrl}/password-reset/${encodeURIComponent(token)}?email=${encodeURIComponent(email)}`;
  const url = new URL(
    `/password-reset/${encodeURIComponent(token)}`,
    frontendConfig.url
  );
  url.searchParams.set('email', email);

  const emailPayload = {
    to: user.email,
    subject: 'Password Reset'
  };

  await mailService.sendMail(
    emailPayload,
    { url },
    'passwordResetEmail'
  );
}

async function resetPassword(token: string, password: string) {
  const { data: rawPayload } =
    encryptionService.verifyTokenSafely(token);
  if (!rawPayload)
    throw createHttpError.BadRequest('Invalid reset token.');

  const { data: payload } =
    PasswordResetTokenSchema.safeParse(rawPayload);
  if (!payload)
    throw createHttpError.BadRequest('Unexpected reset token payload.');

  const user = await getActiveUserByEmail(payload.email);
  if (!user) throw createHttpError.NotFound(messages.EMAIL_NOT_FOUND);

  try {
    await updatePassword(user, password);
  } catch {
    throw createHttpError.InternalServerError(
      'There is a problem resetting your password.'
    );
  }
}

async function updatePassword(user: UserType, newPassword: string) {
  user.password = await encryptionService.generateHash(newPassword);
  await user.save();
}

export default {
  sanitizeUser,
  ...{ loginUser, refreshAccessToken },
  ...{ registerUser, resendEmailVerification },
  ...{ updateUserDetails, verifyUserEmail },

  ...{ forgotPassword, resetPassword, updatePassword }
};
