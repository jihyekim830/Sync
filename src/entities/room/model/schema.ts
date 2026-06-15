import z from 'zod';

// Room

export const RoomStatusSchema = z.enum(['WAITING', 'IN_PROGRESS', 'COMPLETED']);
export type RoomStatus = z.infer<typeof RoomStatusSchema>;

export const RawRoomSchema = z.object({
  id: z.uuid(),
  host_id: z.uuid(),
  invite_code: z.string(),
  name: z.string(),
  status: RoomStatusSchema,
  max_user: z.int(),
});
export type RawRoom = z.infer<typeof RawRoomSchema>;

export const RoomSchema = RawRoomSchema.transform((db) => ({
  id: db.id,
  hostId: db.host_id,
  inviteCode: db.invite_code,
  name: db.name,
  status: db.status,
  maxUser: db.max_user,
}));
export type Room = z.infer<typeof RoomSchema>;

// insert

export const RawRoomInsertArgsSchema = RawRoomSchema.pick({
  host_id: true,
  invite_code: true,
  name: true,
});
export type RawRoomInsertArgs = z.infer<typeof RawRoomInsertArgsSchema>;

export const RoomInsertArgsSchema = RawRoomInsertArgsSchema.transform((db) => ({
  hostId: db.host_id,
  inviteCode: db.invite_code,
  name: db.name,
}));
export type RoomInsertArgs = z.infer<typeof RoomInsertArgsSchema>;

export const RawRoomInsertResultSchema = RawRoomSchema.pick({ id: true, invite_code: true });
export type RawRoomInsertResult = z.infer<typeof RawRoomInsertResultSchema>;

export const RoomInsertResultSchema = RawRoomInsertResultSchema.transform((db) => ({
  idd: db.id,
  inviteCode: db.invite_code,
}));
export type RoomInsertResult = z.infer<typeof RoomInsertResultSchema>;
