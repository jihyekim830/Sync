import { type MessageWithUser, type RawMessageWithUser } from '@/entities/message/model/schema';

export function toRawMessageWithUser(message: MessageWithUser): RawMessageWithUser {
  return {
    id: message.id,
    room_id: message.roomId,
    user_id: message.userId,
    content: message.content,
    type: message.type,
    created_at: message.createdAt,
    user: message.user
      ? {
          id: message.user.id,
          nickname: message.user.nickname,
          profile_img: message.user.profileImg,
        }
      : null,
  };
}
