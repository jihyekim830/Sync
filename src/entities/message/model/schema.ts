import z from 'zod';

export const MessageTypeSchema = z.enum(['TEXT', 'IMAGE']);
export type MessageType = z.infer<typeof MessageTypeSchema>;

// Raw Message (DB Schema mapping)
export const RawMessageSchema = z.object({
  id: z.uuid(),
  room_id: z.uuid(),
  user_id: z.uuid().nullable(),
  content: z.string(),
  type: MessageTypeSchema,
  created_at: z.date(),
});
export type RawMessage = z.infer<typeof RawMessageSchema>;

// Message (transformed to camelCase)
export const MessageSchema = RawMessageSchema.transform((db) => ({
  id: db.id,
  roomId: db.room_id,
  userId: db.user_id,
  content: db.content,
  type: db.type,
  createdAt: db.created_at,
}));
export type Message = z.infer<typeof MessageSchema>;

// TODO: 실제 API 구현하면 스키마 수정
// Room Message (UI/View specific model, extending RawMessage keys)
export const RoomMessageSchema = z.object({
  id: RawMessageSchema.shape.id,
  senderId: z.string(),
  senderNickname: z.string(),
  senderProfileImageUrl: z.string().optional(),
  content: RawMessageSchema.shape.content,
  type: MessageTypeSchema,
  sentAt: z.string(),
});
export type RoomMessage = z.infer<typeof RoomMessageSchema>;
