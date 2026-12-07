import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Friend from "../models/Friend.js";
import User from "../models/User.js";
import * as groupEvents from "../socket/groupEvents.js";

const failure = (status, message) => ({ status, body: { message } });
const success = body => ({ status: 200, body });
const isMember = (conversation, userId) => conversation.participants.some(participant => String(participant.userId) === String(userId));
const isOwner = (conversation, userId) => String(conversation.group?.createdBy) === String(userId);

async function loadGroup(groupId, userId) {
  if (!mongoose.isValidObjectId(groupId)) return { error: failure(400, "Invalid group id") };
  const conversation = await Conversation.findOne({ _id: groupId, type: "group" });
  if (!conversation) return { error: failure(404, "Group not found") };
  if (!isMember(conversation, userId)) return { error: failure(403, "Forbidden") };
  return { conversation };
}

async function publishGroupChange(conversation, actor, content) {
  const message = await Message.create({ conversationId: conversation._id, senderId: actor._id, type: "system", content });
  conversation.lastMessageAt = message.createdAt;
  conversation.lastMessage = { _id: message._id, content: message.content, sender: actor._id, createdAt: message.createdAt };
  try {
    await conversation.save();
  } catch (error) {
    await Message.deleteOne({ _id: message._id }).catch(() => {});
    throw error;
  }
  groupEvents.publishGroupMessage(conversation, message, actor);
  return message;
}

export async function addMembers(groupId, actor, body) {
  const { conversation, error } = await loadGroup(groupId, actor._id);
  if (error) return error;
  const memberIds = body.memberIds;
  if (!Array.isArray(memberIds) || !memberIds.length || memberIds.some(id => !mongoose.isValidObjectId(id))) return failure(400, "Invalid memberIds");
  const uniqueMemberIds = [...new Set(memberIds.map(String))];
  if (uniqueMemberIds.some(id => isMember(conversation, id))) return failure(400, "User is already a member");
  for (const userId of uniqueMemberIds) {
    const [userA, userB] = [String(actor._id), userId].sort();
    if (!await Friend.exists({ userA, userB })) return failure(403, "Only friends may be added");
  }
  const users = await User.find({ _id: { $in: uniqueMemberIds } }).select("displayName").lean();
  if (users.length !== uniqueMemberIds.length) return failure(400, "User not found");
  const joinedAt = new Date();
  conversation.participants.push(...uniqueMemberIds.map(userId => ({ userId, joinedAt })));
  for (const userId of uniqueMemberIds) {
    conversation.unreadCounts.set(userId, 0);
    conversation.hiddenFor.pull(userId);
  }
  const memberNames = users.map(user => user.displayName).join(", ");
  const message = await publishGroupChange(conversation, actor, `${actor.displayName} đã thêm ${memberNames} vào nhóm.`);
  for (const userId of uniqueMemberIds) {
    const membership = { _id: conversation._id, "participants.userId": userId };
    if (!await Conversation.exists(membership)) continue;
    groupEvents.joinGroupRoom(conversation._id, userId);
    if (!await Conversation.exists(membership)) {
      groupEvents.leaveGroupRoom(conversation._id, userId);
      continue;
    }
    groupEvents.publishGroupJoined(conversation._id, userId);
  }
  return success({ conversationId: conversation._id, message });
}

export async function removeMember(groupId, actor, userId, isLeaving) {
  const { conversation, error } = await loadGroup(groupId, actor._id);
  if (error) return error;
  const targetUserId = isLeaving ? String(actor._id) : userId;
  if (!mongoose.isValidObjectId(targetUserId)) return failure(400, "Invalid user id");
  if (isLeaving && isOwner(conversation, targetUserId)) return failure(403, "Owner cannot leave");
  if (!isLeaving && (!isOwner(conversation, actor._id) || isOwner(conversation, targetUserId))) return failure(403, "Forbidden");
  if (!isMember(conversation, targetUserId)) return failure(404, "Member not found");
  const targetUser = await User.findById(targetUserId).select("displayName").lean();
  conversation.participants = conversation.participants.filter(participant => String(participant.userId) !== targetUserId);
  conversation.unreadCounts.delete(targetUserId);
  conversation.hiddenFor.pull(targetUserId);
  conversation.mutedBy = conversation.mutedBy.filter(mute => String(mute.userId) !== targetUserId);
  await conversation.save();
  groupEvents.revokeGroupAccess(conversation._id, targetUserId, isLeaving ? "left" : "kicked");
  const content = isLeaving ? `${actor.displayName} đã rời nhóm.` : `${actor.displayName} đã xóa ${targetUser?.displayName || "thành viên"} khỏi nhóm.`;
  try {
    const message = await publishGroupChange(conversation, actor, content);
    return success({ conversationId: conversation._id, message });
  } catch (error) {
    console.error("Membership removed but system message failed", error);
    groupEvents.publishGroupUpdate(conversation._id);
    return success({ conversationId: conversation._id, message: null });
  }
}

export async function renameGroup(groupId, actor, body) {
  const { conversation, error } = await loadGroup(groupId, actor._id);
  if (error) return error;
  if (!isOwner(conversation, actor._id)) return failure(403, "Forbidden");
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) return failure(400, "Invalid name");
  conversation.group.name = name;
  const message = await publishGroupChange(conversation, actor, `${actor.displayName} đã đổi tên nhóm thành ${name}.`);
  return success({ conversationId: conversation._id, message });
}

export async function disbandGroup(groupId, actor) {
  const { conversation, error } = await loadGroup(groupId, actor._id);
  if (error) return error;
  if (!isOwner(conversation, actor._id)) return failure(403, "Forbidden");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Conversation.deleteOne({ _id: conversation._id }, { session });
      await Message.deleteMany({ conversationId: conversation._id }, { session });
    });
  } catch (error) {
    console.error("Group disband transaction failed", error);
    return failure(503, "Group disband requires a MongoDB deployment supporting transactions");
  } finally {
    await session.endSession();
  }
  for (const participant of conversation.participants) groupEvents.revokeGroupAccess(conversation._id, participant.userId, "disbanded");
  groupEvents.clearGroupRoom(conversation._id);
  return success({ message: "Group disbanded" });
}
