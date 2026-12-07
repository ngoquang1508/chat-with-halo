import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Friend from "../models/Friend.js";
import User from "../models/User.js";
import { io } from "../socket/index.js";
import { emitNewMessage } from "../utils/messageHelper.js";

const member = (c, id) => c.participants.some(p => String(p.userId) === String(id));
const owner = (c, id) => String(c.group?.createdBy) === String(id);

async function load(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) { res.status(400).json({ message: "Invalid group id" }); return null; }
  const c = await Conversation.findOne({ _id: req.params.id, type: "group" });
  if (!c) { res.status(404).json({ message: "Group not found" }); return null; }
  if (!member(c, req.user._id)) { res.status(403).json({ message: "Forbidden" }); return null; }
  return c;
}
async function changed(c, user, content) {
  const message = await Message.create({ conversationId: c._id, senderId: user._id, type: "system", content });
  c.lastMessageAt = message.createdAt;
  c.lastMessage = { _id: message._id, content: message.content, sender: user._id, createdAt: message.createdAt };
  try { await c.save(); } catch (error) { await Message.deleteOne({ _id: message._id }).catch(() => {}); throw error; }
  // Clients refetch the conversation; avoid sending unfiltered historical previews.
  emitNewMessage(io, c, message, user);
  io.to(String(c._id)).emit("group:updated", { conversationId: c._id, conversation: null, message });
  return message;
}
function revoke(id, userId, reason) {
  io.in(String(userId)).socketsLeave(String(id));
  io.to(String(userId)).emit("group:access-revoked", { conversationId: id, reason });
}
export async function addMembers(req, res) {
  try {
    const c = await load(req, res); if (!c) return;
    const ids = req.body.memberIds;
    if (!Array.isArray(ids) || !ids.length || ids.some(id => !mongoose.isValidObjectId(id))) return res.status(400).json({ message: "Invalid memberIds" });
    const unique = [...new Set(ids.map(String))];
    if (unique.some(id => member(c, id))) return res.status(400).json({ message: "User is already a member" });
    const me = String(req.user._id);
    for (const id of unique) {
      const [userA, userB] = [me, id].sort();
      if (!await Friend.exists({ userA, userB })) return res.status(403).json({ message: "Only friends may be added" });
    }
    const users = await User.find({ _id: { $in: unique } }).select("displayName").lean();
    if (users.length !== unique.length) return res.status(400).json({ message: "User not found" });
    const now = new Date();
    c.participants.push(...unique.map(userId => ({ userId, joinedAt: now })));
    for (const id of unique) { c.unreadCounts.set(id, 0); c.hiddenFor.pull(id); }
    const message = await changed(c, req.user, `${req.user.displayName} đã thêm ${users.map(u => u.displayName).join(", ")} vào nhóm.`);
    for (const id of unique) {
      if (!await Conversation.exists({ _id: c._id, "participants.userId": id })) continue;
      io.in(id).socketsJoin(String(c._id));
      if (!await Conversation.exists({ _id: c._id, "participants.userId": id })) { io.in(id).socketsLeave(String(c._id)); continue; }
      io.to(id).emit("group:joined", { conversationId: c._id, conversation: null });
    }
    return res.json({ conversationId: c._id, message });
  } catch (e) { console.error(e); return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
async function remove(req, res, leaving) {
  try {
    const c = await load(req, res); if (!c) return;
    const target = leaving ? String(req.user._id) : req.params.userId;
    if (!mongoose.isValidObjectId(target)) return res.status(400).json({ message: "Invalid user id" });
    if (leaving && owner(c, target)) return res.status(403).json({ message: "Owner cannot leave" });
    if (!leaving && (!owner(c, req.user._id) || owner(c, target))) return res.status(403).json({ message: "Forbidden" });
    if (!member(c, target)) return res.status(404).json({ message: "Member not found" });
    const targetUser = await User.findById(target).select("displayName").lean();
    c.participants = c.participants.filter(p => String(p.userId) !== target);
    c.unreadCounts.delete(target);
    c.hiddenFor.pull(target);
    c.mutedBy = c.mutedBy.filter(m => String(m.userId) !== target);
    await c.save();
    revoke(c._id, target, leaving ? "left" : "kicked");
    let message;
    try { message = await changed(c, req.user, leaving ? `${req.user.displayName} đã rời nhóm.` : `${req.user.displayName} đã xóa ${targetUser?.displayName || "thành viên"} khỏi nhóm.`); }
    catch (error) {
      console.error("Membership removed but system message failed", error);
      io.to(String(c._id)).emit("group:updated", { conversationId: c._id, conversation: null });
      return res.json({ conversationId: c._id, message: null });
    }
    return res.json({ conversationId: c._id, message });
  } catch (e) { console.error(e); return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
export const leaveGroup = (req, res) => remove(req, res, true);
export const kickMember = (req, res) => remove(req, res, false);
export async function renameGroup(req, res) {
  try {
    const c = await load(req, res); if (!c) return;
    if (!owner(c, req.user._id)) return res.status(403).json({ message: "Forbidden" });
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    if (!name || name.length > 100) return res.status(400).json({ message: "Invalid name" });
    c.group.name = name;
    const message = await changed(c, req.user, `${req.user.displayName} đã đổi tên nhóm thành ${name}.`);
    return res.json({ conversationId: c._id, message });
  } catch (e) { console.error(e); return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
export async function disbandGroup(req, res) {
  try {
    const c = await load(req, res); if (!c) return;
    if (!owner(c, req.user._id)) return res.status(403).json({ message: "Forbidden" });
    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        await Conversation.deleteOne({ _id: c._id }, { session });
        await Message.deleteMany({ conversationId: c._id }, { session });
      });
    } catch (error) {
      console.error("Group disband transaction failed", error);
      return res.status(503).json({ message: "Group disband requires a MongoDB deployment supporting transactions" });
    } finally { await session.endSession(); }
    for (const p of c.participants) revoke(c._id, p.userId, "disbanded");
    io.in(String(c._id)).socketsLeave(String(c._id));
    return res.json({ message: "Group disbanded" });
  } catch (e) { console.error(e); return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
