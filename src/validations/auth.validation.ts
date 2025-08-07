import z from 'zod';
import { validateRequest } from 'zod-express-middleware';
import roles from '../constants/roles';

export const AccessTokenSchema = z.object({
  userId: z.string()
});
export const RefreshTokenSchema = z.object({
  /** ID in database */
  id: z.string()
});

export const InvitationTokenSchema = z.object({
  email: z.string().email(),
  user_type: z.string()
});
export const PasswordResetTokenSchema = z.object({
  email: z.string().email()
});

export const RegisterSchema = z.object({
  fullname: z.string(),
  email: z.string().email(),
  password: z.string().min(6).max(32),
  confirm_password: z.string().min(6).max(32),
  user_type: z.nativeEnum(roles),
  is_guest: z.boolean().default(true),
  invitation_token: z.string(),
  isTermsAndConditionsAccepted: z.boolean()
});
export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});
export const UpdateUserDetailsSchema = z.object({
  fullname: z.string().optional()
});
export const VerifyEmailSchema = z.object({
  verification_token: z.string()
});
export const ResendEmailVerificationSchema = z.object({
  email: z.string().email()
});
export const ForgotPasswordSchema = z.object({
  email: z.string().email()
});
export const ResetPasswordSchema = z.object({
  token: z.string(),
  password: z.string(),
  confirm_password: z.string()
});
export const UpdatePasswordSchema = z.object({
  password: z.string(),
  confirm_password: z.string()
});

const register = validateRequest({
  body: RegisterSchema
});
const login = validateRequest({
  body: LoginSchema
});
const updateUserDetails = validateRequest({
  body: UpdateUserDetailsSchema
});
const verifyEmail = validateRequest({
  body: VerifyEmailSchema
});
const resendEmailVerification = validateRequest({
  body: ResendEmailVerificationSchema
});
const forgotPassword = validateRequest({
  body: ForgotPasswordSchema
});
const resetPassword = validateRequest({
  body: ResetPasswordSchema
});
const updatePassword = validateRequest({
  body: UpdatePasswordSchema
});

export default {
  register,
  login,
  updateUserDetails,
  verifyEmail,
  resendEmailVerification,
  forgotPassword,
  resetPassword,
  updatePassword
};
