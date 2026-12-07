import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { updateConversationAfterCreateMessage } from "../utils/messageHelper.js";
import { publishShowConversation, publishNewMessage, publishPinChange, publishRecallEvent } from "../socket/messageEvents.js";

export const sendDirectMessage = async ({ recipientId, content, conversationId, replyTo, user }) => {
  const senderId = user._id;
  let conversation;
  if (!content) return { status: 400, body: { message: "Thiếu nội dung" } };

  if (conversationId) {
    conversation = await Conversation.findById(conversationId);
    if (!conversation) return { status: 404, body: { message: "Conversation not found" } };
  }
  if (!conversation) {
    conversation = await Conversation.create({
      type: "direct",
      participants: [
        { userId: senderId, joinedAt: new Date() },
        { userId: recipientId, joinedAt: new Date() },
      ],
      lastMessageAt: new Date(),
      unreadCounts: new Map(),
    });
  }
  if (conversation.type !== "direct" || !conversation.participants.some(p => String(p.userId) === String(senderId)) || !conversation.participants.some(p => String(p.userId) === String(recipientId))) {
    return { status: 403, body: { message: "Forbidden" } };
  }
  if (replyTo && !await Message.exists({ _id: replyTo, conversationId: conversation._id })) return { status: 400, body: { message: "Invalid reply" } };

  await Conversation.findByIdAndUpdate(conversation._id, { $pull: { hiddenFor: recipientId } });
  publishShowConversation(recipientId, conversation._id);
  const message = await Message.create({ conversationId: conversation._id, senderId, content, replyTo: replyTo || null });
  await message.populate({ path: "replyTo", select: "content senderId isRecalled createdAt" });
  updateConversationAfterCreateMessage(conversation, message, senderId);
  await conversation.save();
  publishNewMessage(conversation, message, user);
  return { status: 201, body: { message } };
};

export const sendGroupMessage = async ({ conversationId, content, replyTo, user, conversation, joinedAt }) => {
  const senderId = user._id;
  if (!content) return { status: 400, body: "Thiếu nội dung" };
  if (replyTo && !await Message.exists({ _id: replyTo, conversationId, createdAt: { $gte: joinedAt }, deletedFor: { $ne: senderId } })) return { status: 400, body: { message: "Invalid reply" } };
  const message = await Message.create({ conversationId, senderId, content, replyTo: replyTo || null });
  await message.populate({ path: "replyTo", select: "content senderId isRecalled createdAt" });
  updateConversationAfterCreateMessage(conversation, message, senderId);
  const currentMembers = new Set(conversation.participants.map(p => String(p.userId)));
  conversation.hiddenFor = conversation.hiddenFor.filter(id => !currentMembers.has(String(id)));
  await conversation.save();
  publishNewMessage(conversation, message, user);
  return { status: 201, body: { message } };
};

export const pinMessage = async ({ id, userId, conversation }) => {
  const message = await Message.findById(id);
  if (!message) return { status: 404, body: { message: "Không tìm thấy tin nhắn" } };
  message.isPinned = true;
  message.pinnedBy = userId;
  message.pinnedAt = new Date();
  await message.save();
  await Conversation.findByIdAndUpdate(message.conversationId, { $addToSet: { pinnedMessages: message._id } });
  publishPinChange(conversation, message, "message:pinned");
  return { status: 200, body: message };
};

export const unpinMessage = async ({ id, conversation }) => {
  const message = await Message.findById(id);
  if (!message) return { status: 404, body: { message: "Không tìm thấy tin nhắn" } };
  message.isPinned = false;
  message.pinnedBy = null;
  message.pinnedAt = null;
  await message.save();
  await Conversation.findByIdAndUpdate(message.conversationId, { $pull: { pinnedMessages: message._id } });
  publishPinChange(conversation, message, "message:unpinned");
  return { status: 200, body: message };
};

export const hideMessage = async ({ id, userId }) => {
  const message = await Message.findByIdAndUpdate(id, { $addToSet: { deletedFor: userId } }, { new: true });
  if (!message) return { status: 404, body: { message: "Không tìm thấy tin nhắn" } };
  return { status: 200, body: message };
};

export const recallMessage = async ({ id, userId }) => {
  const message = await Message.findById(id);
  if (!message) return { status: 404, body: { message: "Không tìm thấy tin nhắn" } };
  if (message.senderId.toString() !== userId.toString()) return { status: 403, body: { message: "Không có quyền thu hồi" } };
  const wasPinned = message.isPinned;
  message.isRecalled = true;
  message.recalledAt = new Date();
  message.content = null;
  message.isPinned = false;
  message.pinnedBy = null;
  message.pinnedAt = null;
  await message.save();
  await Conversation.findOneAndUpdate(
    { _id: message.conversationId, "lastMessage._id": message._id },
    { $set: { "lastMessage.content": null, "lastMessage.isRecalled": true } },
  );
  if (wasPinned) {
    await Conversation.findByIdAndUpdate(message.conversationId, { $pull: { pinnedMessages: message._id } });
    publishRecallEvent(message, "message:unpinned");
  }
  publishRecallEvent(message, "message:recalled");
  return { status: 200, body: message };
};
