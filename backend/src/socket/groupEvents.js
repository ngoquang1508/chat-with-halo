import { io } from "./index.js";
import { emitNewMessage } from "./newMessageEvents.js";

export function publishGroupMessage(conversation, message, actor) {
  emitNewMessage(io, conversation, message, actor);
  io.to(String(conversation._id)).emit("group:updated", {
    conversationId: conversation._id,
    conversation: null,
    message,
  });
}

export function publishGroupUpdate(conversationId) {
  io.to(String(conversationId)).emit("group:updated", { conversationId, conversation: null });
}

export function revokeGroupAccess(conversationId, userId, reason) {
  io.in(String(userId)).socketsLeave(String(conversationId));
  io.to(String(userId)).emit("group:access-revoked", { conversationId, reason });
}

export function joinGroupRoom(conversationId, userId) {
  io.in(userId).socketsJoin(String(conversationId));
}

export function leaveGroupRoom(conversationId, userId) {
  io.in(userId).socketsLeave(String(conversationId));
}

export function publishGroupJoined(conversationId, userId) {
  io.to(userId).emit("group:joined", { conversationId, conversation: null });
}

export function clearGroupRoom(conversationId) {
  io.in(String(conversationId)).socketsLeave(String(conversationId));
}
