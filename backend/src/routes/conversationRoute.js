import express from "express";
import {
  createConversation,
  getConversations,
  getGroups,
  reopenGroup,
  getConversationById,
  getMessages,
  getMessagesAround,
  markAsSeen,
  hideConversation,
  leaveConversation,
  muteConversation,
  getPinnedMessages,
} from "../controllers/conversationController.js";
import { checkFriendship } from "../middlewares/friendMiddleware.js";

import { conversationAccess } from "../middlewares/conversationAccess.js";
import { leaveGroup } from "../controllers/groupController.js";
import { lockRoute } from "../utils/conversationLock.js";
const router = express.Router();

router.post("/", (req, res, next) => {
  const { type, memberIds, recipientId } = req.body;
  if (recipientId != null || !Array.isArray(memberIds) || !memberIds.length || (type === "direct" && memberIds.length !== 1)) return res.status(400).json({ message: "Invalid participants" });
  next();
}, checkFriendship, createConversation);
router.get("/", getConversations);
router.get("/groups", getGroups);
const locked = (...handlers) => lockRoute(req => req.params.conversationId || req.params.id, ...handlers);
router.patch("/:conversationId/reopen", locked(conversationAccess, reopenGroup));
router.get("/:conversationId", locked(conversationAccess, getConversationById));
router.get("/:conversationId/messages", locked(conversationAccess, getMessages));
router.get("/:conversationId/messages/around/:messageId", locked(conversationAccess, getMessagesAround));
router.patch("/:conversationId/seen", locked(conversationAccess, markAsSeen));
router.patch("/:conversationId/hide", locked(conversationAccess, hideConversation));
router.patch("/:conversationId/leave", locked((req, res, next) => { req.params.id = req.params.conversationId; next(); }, leaveGroup));
router.patch("/:conversationId/mute", locked(conversationAccess, muteConversation));
router.get("/:id/pinned-messages", locked(conversationAccess, getPinnedMessages))

export default router;
