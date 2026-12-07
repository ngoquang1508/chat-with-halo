import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export async function conversationAccess(req, res, next) {
  try {
    const id = req.params.conversationId || req.params.id;
    if (!mongoose.isValidObjectId(id)) return res.status(400).json({ message: "Invalid conversation id" });
    const conversation = await Conversation.findById(id);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });
    const participant = conversation.participants.find(p => String(p.userId) === String(req.user._id));
    if (!participant) return res.status(403).json({ message: "Forbidden" });
    req.conversation = conversation;
    req.joinedAt = conversation.type === "group" ? participant.joinedAt : null;
    next();
  } catch (e) { return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
export async function messageAccess(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid message id" });
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ message: "Message not found" });
    const conversation = await Conversation.findById(message.conversationId);
    const participant = conversation?.participants.find(p => String(p.userId) === String(req.user._id));
    if (!participant || (conversation.type === "group" && message.createdAt < participant.joinedAt)) return res.status(403).json({ message: "Forbidden" });
    req.conversation = conversation;
    req.joinedAt = conversation.type === "group" ? participant.joinedAt : null;
    next();
  } catch (e) { return res.status(500).json({ message: "Lỗi hệ thống" }); }
}
