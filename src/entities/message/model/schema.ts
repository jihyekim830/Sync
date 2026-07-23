import z from 'zod';

export const MessageTypeSchema = z.enum(['TEXT', 'IMAGE']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// Raw Message
export const RawMessageSchema = z.object({
  id: z.uuid(),
  room_id: z.uuid(),
  user_id: z.uuid().nullable(),
  content: z.string(),
  type: MessageTypeSchema,
  created_at: z.coerce.date(),
});
export type RawMessage = z.infer<typeof RawMessageSchema>;

// Message
export const MessageSchema = RawMessageSchema.transform((db) => ({
  id: db.id,
  roomId: db.room_id,
  userId: db.user_id,
  content: db.content,
  type: db.type,
  createdAt: db.created_at,
}));
export type Message = z.infer<typeof MessageSchema>;

// Raw Message With User
export const RawMessageWithUserSchema = RawMessageSchema.extend({
  user: z
    .object({
      id: z.uuid(),
      nickname: z.string(),
      profile_img: z.string().nullable(),
    })
    .nullable(),
});
export type RawMessageWithUser = z.infer<typeof RawMessageWithUserSchema>;

// Message With User
export const MessageWithUserSchema = RawMessageWithUserSchema.transform((db) => ({
  id: db.id,
  roomId: db.room_id,
  userId: db.user_id,
  content: db.content,
  type: db.type,
  createdAt: db.created_at,
  user: db.user
    ? {
        id: db.user.id,
        nickname: db.user.nickname,
        profileImg: db.user.profile_img,
      }
    : null,
}));
export type MessageWithUser = z.infer<typeof MessageWithUserSchema>;

// Message Select By Room Id
export const RawMessagesSelectByRoomIdArgsSchema = z.object({
  room_id: z.uuid(),
  user_id: z.uuid(),
  cursor: z.string().optional(),
});
export type RawMessagesSelectByRoomIdArgs = z.infer<typeof RawMessagesSelectByRoomIdArgsSchema>;

export const RawMessagesSelectByRoomIdResultSchema = z.object({
  messages: z.array(RawMessageWithUserSchema),
  next_cursor: z.string().nullable(),
  has_more: z.boolean(),
});
export type RawMessagesSelectByRoomIdResult = z.infer<typeof RawMessagesSelectByRoomIdResultSchema>;

export const MessagesSelectByRoomIdResultSchema = RawMessagesSelectByRoomIdResultSchema.transform(
  (db) => ({
    messages: db.messages.map((msg) => MessageWithUserSchema.parse(msg)),
    nextCursor: db.next_cursor,
    hasMore: db.has_more,
  }),
);
export type MessagesSelectByRoomIdResult = z.infer<typeof MessagesSelectByRoomIdResultSchema>;

// Message Insert

export const RawMessageInsertArgsSchema = z.object({
  room_id: z.uuid(),
  user_id: z.uuid(),
  content: z.string(),
  type: MessageTypeSchema,
});
export type RawMessageInsertArgs = z.infer<typeof RawMessageInsertArgsSchema>;
