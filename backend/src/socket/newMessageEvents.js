export const emitNewMessage = (io, conversation, message, sender) => {
  const emit = (room, visibleMessage) => io.to(room).emit("new-message", {
    message: visibleMessage,
    conversation: {
      _id: conversation._id,
      lastMessage: {
        _id: message._id,
        content: message.content,
        createdAt: message.createdAt,
        sender: {
          _id: sender._id,
          displayName: sender.displayName,
          avatarUrl: sender.avatarUrl,
        },
      },
      lastMessageAt: message.createdAt,
    },
    unreadCounts: Object.fromEntries(conversation.unreadCounts),
  });
  if (conversation.type !== "group") return emit(conversation._id.toString(), message);
  for (const participant of conversation.participants) {
    const visible = message.toObject();
    if (visible.replyTo && (!visible.replyTo.createdAt || visible.replyTo.createdAt < participant.joinedAt)) visible.replyTo = null;
    emit(String(participant.userId), visible);
  }
};
