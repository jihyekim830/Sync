import z from 'zod';

// Room Member
export const RawRoomMemberSchema = z.object({
  room_id: z.uuid(),
  user_id: z.uuid(),
  joined_at: z.coerce.date(),
});
export type RawRoomMember = z.infer<typeof RawRoomMemberSchema>;

export const RoomMemberSchema = RawRoomMemberSchema.transform((db) => ({
  roomId: db.room_id,
  userId: db.user_id,
  joinedAt: db.joined_at,
}));
export type RoomMember = z.infer<typeof RoomMemberSchema>;

// Room Member Select Count
export const RawRoomMemberSelectCountResultSchema = z.object({
  count: z.int().nonnegative().nullable(),
});
export type RawRoomMemberSelectCountResult = z.infer<typeof RawRoomMemberSelectCountResultSchema>;

export const RoomMemberSelectCountResultSchema = RawRoomMemberSelectCountResultSchema.transform(
  (db) => ({ count: db.count ?? 0 }),
);
export type RoomMemberSelectCountResult = z.infer<typeof RoomMemberSelectCountResultSchema>;

// Room Member Upsert
export const RawRoomMemberUpsertArgsSchema = RawRoomMemberSchema.pick({
  room_id: true,
  user_id: true,
});
export type RawRoomMemberUpsertArgs = z.infer<typeof RawRoomMemberUpsertArgsSchema>;

export const RawRoomMemberUpsertResultSchema = RawRoomMemberSchema.pick({
  room_id: true,
  user_id: true,
});
export type RawRoomMemberUpsertResult = z.infer<typeof RawRoomMemberUpsertResultSchema>;

export const RoomMemberUpsertResultSchema = RawRoomMemberUpsertResultSchema.transform((db) => ({
  roomId: db.room_id,
  userId: db.user_id,
}));
export type RoomMemberUpsertResult = z.infer<typeof RoomMemberUpsertResultSchema>;

// Room Member Select By Room Id And User Id
export const RawRoomMemberSelectByRoomIdAndUserIdArgsSchema = RawRoomMemberSchema.pick({
  room_id: true,
  user_id: true,
});
export type RawRoomMemberSelectByRoomIdAndUserIdArgs = z.infer<
  typeof RawRoomMemberSelectByRoomIdAndUserIdArgsSchema
>;
