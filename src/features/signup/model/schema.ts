import z from 'zod';

// Policy
export const MAX_NICKNAME_LENGTH = 10;
export const MIN_PASSWORD_LENGTH = 6;

// Schema
export const SignupSchema = z
  .object({
    email: z.email(),
    nickname: z.string().min(1).max(MAX_NICKNAME_LENGTH),
    password: z.string().min(MIN_PASSWORD_LENGTH),
    passwordConfirm: z.string(),
  })
  .refine((data) => data.password === data.passwordConfirm, {
    path: ['passwordConfirm'],
  });

export type Signup = z.infer<typeof SignupSchema>;
