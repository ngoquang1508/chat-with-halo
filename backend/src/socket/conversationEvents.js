import { io } from "./index.js";

export const publishNewGroup = (participants, conversationId, userId, formatted) => {
  for (const participant of participants) {
    const id = String(participant._id);
    io.in(id).socketsJoin(String(conversationId));
    if (id !== userId) io.to(id).emit("new-group", formatted);
  }
};

export const publishSeen = (type, conversationId, updated) => {
  if (type === "group") {
    io.to(conversationId).emit("group:updated", { conversationId, conversation: null });
  } else io.to(conversationId).emit("read-message", {
    conversation: updated,
    lastMessage: {
      _id: updated?.lastMessage?._id,
      content: updated?.lastMessage?.content,
      createdAt: updated?.lastMessage?.createdAt,
      sender: updated?.lastMessage?.sender,
    },
  });
};
