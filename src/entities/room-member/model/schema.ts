import z from 'zod';

export const RoomMemberRoomIdSchema = z.uuid();
export type RoomMemberRoomId = z.infer<typeof RoomMemberRoomIdSchema>;

export const RoomMemberUserIdSchema = z.uuid();
export type RoomMemberUserId = z.infer<typeof RoomMemberUserIdSchema>;

// Room Member
export const RawRoomMemberSchema = z.object({
  room_id: RoomMemberRoomIdSchema,
  user_id: RoomMemberUserIdSchema,
  joined_at: z.coerce.date(),
});
export type RawRoomMember = z.infer<typeof RawRoomMemberSchema>;

export const RoomMemberSchema = RawRoomMemberSchema.transform((db) => ({
  roomId: db.room_id,
  userId: db.user_id,
  joinedAt: db.joined_at,
}));
export type RoomMember = z.infer<typeof RoomMemberSchema>;

// Room Member With User
export const RawRoomMemberWithUserSchema = RawRoomMemberSchema.extend({
  user: z.object({
    id: RoomMemberUserIdSchema,
    nickname: z.string(),
    profile_img: z.string().nullable(),
  }),
});
export type RawRoomMemberWithUser = z.infer<typeof RawRoomMemberWithUserSchema>;

export const RoomMemberWithUserSchema = RawRoomMemberWithUserSchema.transform((db) => ({
  roomId: db.room_id,
  userId: db.user_id,
  joinedAt: db.joined_at,
  user: {
    id: db.user.id,
    nickname: db.user.nickname,
    profileImg: db.user.profile_img,
  },
}));
export type RoomMemberWithUser = z.infer<typeof RoomMemberWithUserSchema>;

// Room Member Presence Payload
export const RoomMemberPresencePayloadSchema = z.object({
  userId: RoomMemberUserIdSchema,
  nickname: z.string(),
  onlineAt: z.iso.datetime(),
});
export type RoomMemberPresencePayload = z.infer<typeof RoomMemberPresencePayloadSchema>;

// Room Member Left Broadcast Payload
export const RoomMemberLeftBroadcastPayloadSchema = z.object({
  userId: RoomMemberUserIdSchema,
});
export type RoomMemberLeftBroadcastPayload = z.infer<typeof RoomMemberLeftBroadcastPayloadSchema>;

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

// Room Member Select By Room Id Result
export const RawRoomMembersSelectByRoomIdResultSchema = z.array(RawRoomMemberWithUserSchema);
export type RawRoomMembersSelectByRoomIdResult = z.infer<
  typeof RawRoomMembersSelectByRoomIdResultSchema
>;

export const RoomMembersSelectByRoomIdResultSchema = z.array(RoomMemberWithUserSchema);
export type RoomMembersSelectByRoomIdResult = z.infer<typeof RoomMembersSelectByRoomIdResultSchema>;

// Room Member Delete By Room Id And User Id
export const RawRoomMemberDeleteByRoomIdAndUserIdArgsSchema = RawRoomMemberSchema.pick({
  room_id: true,
  user_id: true,
});
export type RawRoomMemberDeleteByRoomIdAndUserIdArgs = z.infer<
  typeof RawRoomMemberDeleteByRoomIdAndUserIdArgsSchema
>;

// Joined Room Ids Select By User Id Result
export const RawJoinedRoomIdsSelectByUserIdResultSchema = z.array(
  RawRoomMemberSchema.pick({ room_id: true }),
);
export type RawJoinedRoomIdsSelectByUserIdResult = z.infer<
  typeof RawJoinedRoomIdsSelectByUserIdResultSchema
>;
