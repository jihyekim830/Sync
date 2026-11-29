import z from 'zod';

export const MessageIdSchema = z.uuid();
export type MessageId = z.infer<typeof MessageIdSchema>;

export const MessageTypeSchema = z.enum(['TEXT', 'IMAGE']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// Raw Message
export const RawMessageSchema = z.object({
  id: MessageIdSchema,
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
  joined_at: z.date(),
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

// Message Select By Id
export const RawMessageSelectByIdArgsSchema = z.object({
  id: MessageIdSchema,
  room_id: z.uuid(),
  user_id: z.uuid(),
});
export type RawMessageSelectByIdArgs = z.infer<typeof RawMessageSelectByIdArgsSchema>;

export const RawMessageSelectByIdResultSchema = RawMessageWithUserSchema.nullable();
export type RawMessageSelectByIdResult = z.infer<typeof RawMessageSelectByIdResultSchema>;

export const MessageSelectByIdResultSchema = RawMessageSelectByIdResultSchema.transform((db) =>
  db ? MessageWithUserSchema.parse(db) : null,
);
export type MessageSelectByIdResult = z.infer<typeof MessageSelectByIdResultSchema>;

// Message Insert
export const RawMessageInsertArgsSchema = z.object({
  id: MessageIdSchema,
  room_id: z.uuid(),
  user_id: z.uuid(),
  content: z.string(),
  type: MessageTypeSchema,
});
export type RawMessageInsertArgs = z.infer<typeof RawMessageInsertArgsSchema>;

// Send Message Params
export const SendMessageParamsSchema = z.object({
  id: MessageIdSchema,
  roomId: z.uuid(),
  type: MessageTypeSchema,
  content: z.string(),
});
export type SendMessageParams = z.infer<typeof SendMessageParamsSchema>;

// Upload Message Image Result
export const RawUploadMessageImageResultSchema = z.object({
  image_url: z.string(),
  storage_path: z.string(),
});
export type RawUploadMessageImageResult = z.infer<typeof RawUploadMessageImageResultSchema>;

export const UploadMessageImageResultSchema = RawUploadMessageImageResultSchema.transform(
  (raw) => ({
    imageUrl: raw.image_url,
    storagePath: raw.storage_path,
  }),
);
export type UploadMessageImageResult = z.infer<typeof UploadMessageImageResultSchema>;
