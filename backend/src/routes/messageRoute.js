import express from "express";

import {
  sendDirectMessage,
  sendGroupMessage,
  pinMessage,
  unpinMessage,
  hideMessage,
  recallMessage,
} from "../controllers/messageController.js";
import {
  checkFriendship,
  checkGroupMembership,
} from "../middlewares/friendMiddleware.js";

import { messageAccess } from "../middlewares/conversationAccess.js";
import Message from "../models/Message.js";
import { lockRoute } from "../utils/conversationLock.js";
const messageLock = (...handlers) => lockRoute(async req => (await Message.findById(req.params.id).select("conversationId").lean())?.conversationId, ...handlers);
const router = express.Router();

router.post("/direct", checkFriendship, sendDirectMessage);
router.post("/group", lockRoute(req => req.body.conversationId, checkGroupMembership, sendGroupMessage));
router.put("/:id/pin", messageLock(messageAccess, pinMessage));
router.put("/:id/unpin", messageLock(messageAccess, unpinMessage));
router.put("/:id/hide", messageLock(messageAccess, hideMessage));
router.put("/:id/recall", messageLock(messageAccess, recallMessage));

export default router;
