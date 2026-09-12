import z from 'zod';

export const UserIdSchema = z.uuid();
export type UserId = z.infer<typeof UserIdSchema>;

// Raw User
export const RawUserSchema = z.object({
  id: UserIdSchema,
  nickname: z.string().max(10),
  email: z.email(),
  profile_img: z.string().nullable(),
  created_at: z.coerce.date(),
});
export type RawUser = z.infer<typeof RawUserSchema>;

// User
export const UserSchema = RawUserSchema.transform((db) => ({
  id: db.id,
  nickname: db.nickname,
  email: db.email,
  profileImg: db.profile_img,
  createdAt: db.created_at,
}));
export type User = z.infer<typeof UserSchema>;

// User Select By Id
export const RawUserSelectByIdArgsSchema = RawUserSchema.pick({
  id: true,
});
export type RawUserSelectByIdArgs = z.infer<typeof RawUserSelectByIdArgsSchema>;
