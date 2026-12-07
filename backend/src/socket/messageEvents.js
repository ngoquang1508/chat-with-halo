import { io } from "./index.js";
import { emitNewMessage } from "./newMessageEvents.js";

export const publishShowConversation = (recipientId, conversationId) => {
  io.to(recipientId.toString()).emit("show-conversation", { conversationId });
};

export const publishNewMessage = (conversation, message, sender) => {
  emitNewMessage(io, conversation, message, sender);
};

export const publishPinChange = (conversation, message, event) => {
  if (conversation.type === "group") {
    for (const p of conversation.participants) {
      if (message.createdAt >= p.joinedAt) io.to(String(p.userId)).emit(event, message);
    }
  } else {
    io.to(message.conversationId.toString()).emit(event, message);
  }
};

export const publishRecallEvent = (message, event) => {
  io.to(message.conversationId.toString()).emit(event, {
    _id: message._id,
    conversationId: message.conversationId,
  });
};
