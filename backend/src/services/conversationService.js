import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { publishNewGroup, publishSeen } from "../socket/conversationEvents.js";

const respond = (status, body) => ({ status, body });

export const createConversation = async (input) => {
  try {
    const { type, name, memberIds } = input.body;
    const userId = input.user._id.toString();

    if (type !== "direct" && type !== "group") {
      return respond(400, { message: "Conversation type không hợp lệ" });
    }

    if (
      type === "group" &&
      (!name ||
        !memberIds ||
        !Array.isArray(memberIds) ||
        memberIds.length === 0)
    ) {
      return respond(400, {
        message: "Tên nhóm và danh sách thành viên là bắt buộc",
      });
    }

    let conversation;

    if (type === "direct") {
      const participantId = memberIds[0];

      conversation = await Conversation.findOne({
        type: "direct",
        "participants.userId": { $all: [userId, participantId] },
      });

      if (!conversation) {
        conversation = new Conversation({
          type: "direct",
          participants: [{ userId }, { userId: participantId }],
          lastMessageAt: new Date(),
        });
        await conversation.save();
      } else {
        // clear hiddenFor cho user hiện tại khi mở lại convo bị ẩn
        await Conversation.findByIdAndUpdate(conversation._id, {
          $pull: { hiddenFor: userId },
        });

        conversation = await Conversation.findById(conversation._id);
      }
    }

    if (type === "group") {
      const uniqueMemberIds = Array.from(
        new Set(memberIds.map((id) => id.toString())),
      ).filter((id) => id !== userId);

      conversation = new Conversation({
        type: "group",
        participants: [
          { userId },
          ...uniqueMemberIds.map((id) => ({ userId: id })),
        ],
        group: {
          name,
          createdBy: userId,
        },
        lastMessageAt: new Date(),
      });

      await conversation.save();
    }

    await conversation.populate([
      { path: "participants.userId", select: "displayName avatarUrl" },
      { path: "seenBy", select: "displayName avatarUrl" },
      { path: "lastMessage.sender", select: "displayName avatarUrl" },
    ]);

    const participants = (conversation.participants || []).map((p) => ({
      _id: p.userId?._id,
      displayName: p.userId?.displayName,
      avatarUrl: p.userId?.avatarUrl ?? null,
      joinedAt: p.joinedAt,
    }));

    const formatted = { ...conversation.toObject(), participants };

    if (type === "group") {
      publishNewGroup(participants, conversation._id, userId, formatted);
    }

    return respond(201, { conversation: formatted });
  } catch (error) {
    console.error("Lỗi khi tạo conversation: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

const listConversations = async (input, groupsOnly = false) => {
  try {
    const userId = input.user._id;

    const conversations = await Conversation.find({
      "participants.userId": userId,
      ...(groupsOnly ? { type: "group" } : { hiddenFor: { $ne: userId } }),
    })
      .sort({ lastMessageAt: -1 })
      .populate({
        path: "participants.userId",
        select: "displayName avatarUrl",
      })
      .populate({
        path: "lastMessage.sender",
        select: "displayName avatarUrl",
      })
      .populate({
        path: "seenBy",
        select: "displayName avatarUrl",
      })
      .lean(); // Tối ưu: Dùng lean() để giảm tải bộ nhớ RAM Mongoose Document

    const formatted = conversations.map((convo) => {
      const own = convo.participants.find(p => String(p.userId?._id) === String(userId));
      if (convo.type === "group" && convo.lastMessage?.createdAt < own?.joinedAt) convo.lastMessage = null;
      const participants = (convo.participants || []).map((p) => ({
        _id: p.userId?._id,
        displayName: p.userId?.displayName,
        avatarUrl: p.userId?.avatarUrl ?? null,
        joinedAt: p.joinedAt,
      }));

      return {
        ...convo,
        unreadCounts: convo.unreadCounts || {},
        participants: participants,
      };
    });

    return respond(200, { conversations: formatted });
  } catch (error) {
    console.error("Lỗi khi gọi getConversations: ", error);
    return respond(500, {
      message: "Lỗi hệ thống",
    });
  }
};

export const getConversations = (input) => listConversations(input);
export const getGroups = (input) => listConversations(input, true);

export const reopenGroup = async (input) => {
  try {
    const { conversationId } = input.params;
    const userId = input.user._id;
    // Include membership in the update so a removed member cannot reopen a group.
    const conversation = await Conversation.findOneAndUpdate(
      { _id: conversationId, type: "group", "participants.userId": userId },
      { $pull: { hiddenFor: userId } },
      { new: true },
    );
    if (!conversation) return respond(404, { message: "Group not found" });
    return respond(200, { message: "Conversation đã được mở lại." });
  } catch (error) {
    console.error("Lỗi khi mở lại group: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const getConversationById = async (input) => {
  try {
    const { conversationId } = input.params;
    const conversation = await Conversation.findById(conversationId)
      .populate({
        path: "participants.userId",
        select: "displayName avatarUrl",
      })
      .populate({ path: "lastMessage.sender", select: "displayName avatarUrl" })
      .populate({ path: "seenBy", select: "displayName avatarUrl" })
      .lean(); // Tối ưu: Dùng lean() để giải phóng RAM

    if (!conversation) {
      return respond(404, { message: "Không tìm thấy" });
    }

    if (input.joinedAt && conversation.lastMessage?.createdAt < input.joinedAt) conversation.lastMessage = null;
    const participants = (conversation.participants || []).map((p) => ({
      _id: p.userId?._id,
      displayName: p.userId?.displayName,
      avatarUrl: p.userId?.avatarUrl ?? null,
      joinedAt: p.joinedAt,
    }));

    return respond(200, { conversation: { ...conversation, participants } });
  } catch (error) {
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const getMessages = async (input) => {
  try {
    const { conversationId } = input.params;
    const { limit = 50, cursor } = input.query;
    const userId = input.user._id;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return respond(400, {
        message: "conversationId không hợp lệ",
      });
    }

    const query = {
      conversationId,
      deletedFor: { $ne: userId }, // lọc tin bị ẩn
    };

    if (input.joinedAt) query.createdAt = { $gte: input.joinedAt };
    if (cursor) query.createdAt = { ...query.createdAt, $lt: new Date(cursor) };

    let messages = await Message.find(query)
      .select("+isRecalled +recalledAt +deletedFor")
      .sort({ createdAt: -1 })
      .limit(Number(limit) + 1)
      .populate({
        path: "replyTo",
        select: "content senderId isRecalled",
        match: { conversationId, ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}) },
      })
      .lean(); // Tối ưu: Dùng lean()

    let nextCursor = null;
    if (messages.length > Number(limit)) {
      const nextMessage = messages[messages.length - 1];
      nextCursor = nextMessage.createdAt ? new Date(nextMessage.createdAt).toISOString() : null;
      messages.pop();
    }

    messages.reverse();

    return respond(200, {
      messages,
      nextCursor,
    });
  } catch (error) {
    console.error("Lỗi khi gọi getMessages: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const getMessagesAround = async (input) => {
  try {
    const { conversationId, messageId } = input.params;
    const limit = Math.min(Math.max(Number(input.query.limit) || 20, 4), 50);
    const userId = input.user._id;

    if (
      !mongoose.Types.ObjectId.isValid(conversationId) ||
      !mongoose.Types.ObjectId.isValid(messageId)
    ) {
      return respond(400, {
        message: "conversationId hoặc messageId không hợp lệ",
      });
    }

    const baseFilter = {
      conversationId,
      deletedFor: { $ne: userId },
      ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}),
    };

    const target = await Message.findOne({
      _id: messageId,
      ...baseFilter,
    })
      .select("+isRecalled +recalledAt +deletedFor")
      .populate({
        path: "replyTo",
        select: "content senderId isRecalled",
        match: { conversationId, ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}) },
      })
      .lean();

    if (!target) {
      return respond(404, {
        message: "Tin nhắn không tồn tại hoặc đã bị xóa",
      });
    }

    const beforeLimit = Math.floor(limit / 2);
    const afterLimit = limit - beforeLimit;

    const [beforeRaw, afterRaw] = await Promise.all([
      Message.find({
        ...baseFilter,
        createdAt: { ...(input.joinedAt ? { $gte: input.joinedAt } : {}), $lt: target.createdAt },
      })
        .select("+isRecalled +recalledAt +deletedFor")
        .sort({ createdAt: -1 })
        .limit(beforeLimit + 1)
        .populate({
          path: "replyTo",
          select: "content senderId isRecalled",
        match: { conversationId, ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}) },
        })
        .lean(),
      Message.find({
        ...baseFilter,
        createdAt: { ...(input.joinedAt ? { $gte: input.joinedAt } : {}), $gt: target.createdAt },
      })
        .select("+isRecalled +recalledAt +deletedFor")
        .sort({ createdAt: 1 })
        .limit(afterLimit + 1)
        .populate({
          path: "replyTo",
          select: "content senderId isRecalled",
        match: { conversationId, ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}) },
        })
        .lean(),
    ]);

    let nextCursor = null;
    if (beforeRaw.length > beforeLimit) {
      const oldestReturned = beforeRaw[beforeLimit - 1];
      nextCursor = oldestReturned?.createdAt
        ? new Date(oldestReturned.createdAt).toISOString()
        : null;
      beforeRaw.pop();
    }

    let hasMoreAfter = false;
    if (afterRaw.length > afterLimit) {
      hasMoreAfter = true;
      afterRaw.pop();
    }

    beforeRaw.reverse();
    const messages = [...beforeRaw, target, ...afterRaw];

    return respond(200, {
      messages,
      nextCursor,
      hasMoreAfter,
    });
  } catch (error) {
    console.error("Lỗi khi gọi getMessagesAround: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const markAsSeen = async (input) => {
  try {
    const { conversationId } = input.params;
    const userId = input.user._id.toString();

    const conversation = await Conversation.findById(conversationId).lean();

    if (!conversation) {
      return respond(404, {
        message: "Conversation không tồn tại",
      });
    }

    const last = conversation.lastMessage;
    if (input.joinedAt && last?.createdAt < input.joinedAt) return respond(200, { message: "No visible messages" });

    if (!last) {
      return respond(200, {
        message: "Không có tin nhắn cuối cùng để đánh dấu là đã đọc.",
      });
    }

    if (last.sender?.toString() === userId) {
      return respond(200, { message: "Sender không cần mark as seen" });
    }

    const updated = await Conversation.findByIdAndUpdate(
      conversationId,
      {
        $addToSet: { seenBy: userId },
        $set: { [`unreadCounts.${userId}`]: 0 },
      },
      { new: true },
    )
      .populate("participants.userId", "displayName avatarUrl")
      .populate("lastMessage.sender", "displayName avatarUrl")
      .populate("seenBy", "displayName avatarUrl");

    publishSeen(conversation.type, conversationId, updated);

    return respond(200, {
      message: "Marked as seen",
      seenBy: updated?.seenBy || [],
      myUnreadCount: updated?.unreadCounts[userId] || 0,
    });
  } catch (error) {
    console.error("Lỗi xảy ra khi gọi markAsSeem: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const hideConversation = async (input) => {
  try {
    const { conversationId } = input.params;
    const userId = input.user._id;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return respond(404, { message: "Conversation không tồn tại" });
    }

    if (
      !conversation.participants.some(
        (p) => p.userId.toString() === userId.toString(),
      )
    ) {
      return respond(403, { message: "Unauthorized" });
    }

    await Conversation.findByIdAndUpdate(conversationId, {
      $addToSet: { hiddenFor: userId },
    });

    return respond(200, { message: "Conversation đã được ẩn." });
  } catch (error) {
    console.error("Lỗi khi hide conversation: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const leaveConversation = async (input) => {
  try {
    const { conversationId } = input.params;
    const userId = input.user._id;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return respond(404, { message: "Conversation không tồn tại" });
    }

    if (conversation.type !== "group") {
      return respond(400, { message: "Chỉ áp dụng cho group chat" });
    }

    const isMember = conversation.participants.some(
      (p) => p.userId.toString() === userId.toString(),
    );

    if (!isMember) {
      return respond(403, { message: "Unauthorized" });
    }

    const isOwner =
      conversation.group.createdBy.toString() === userId.toString(); // kiểm tra có phải người tạo nhóm không
    const memberCount = conversation.participants.length;

    // nếu nhóm chỉ có 1 người -> xóa group
    if (isOwner && memberCount === 1) {
      await Conversation.findByIdAndDelete(conversationId);
      await Message.deleteMany({ conversationId });
      return respond(200, { message: "Đã giải tán nhóm" });
    }

    if (isOwner && memberCount > 1) {
      // chuyển owner cho người join sớm nhất (không phải mình)
      const newOwner = conversation.participants.find(
        (p) => p.userId.toString() !== userId.toString(),
      );
      await Conversation.findByIdAndUpdate(conversationId, {
        $pull: { participants: { userId } },
        $set: { "group.createdBy": newOwner.userId },
      });
    } else {
      // member thường -> rời nhóm
      await Conversation.findByIdAndUpdate(conversationId, {
        $pull: { participants: { userId } },
      });
    }

    // tạo system message thông báo rời nhóm
    await Message.create({
      conversationId,
      senderId: userId,
      type: "system",
      content: `${input.user.displayName} đã rời nhóm.`,
    });

    return respond(200, { message: "Đã rời nhóm" });
  } catch (error) {
    console.error("Lỗi khi leaveConversation: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const muteConversation = async (input) => {
  try {
    const { conversationId } = input.params;
    const { mutedUntil } = input.body; // null = vĩnh viễn, Date string = nó thời hạn
    const userId = input.user._id;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return respond(404, { message: "Conversation không tồn tại" });
    }

    const isMember = conversation.participants.some(
      (p) => p.userId.toString() === userId.toString(),
    );

    if (!isMember) {
      return respond(403, { message: "Unauthorized" });
    }

    const alreadyMuted = conversation.mutedBy.some(
      (m) => m.userId.toString() === userId.toString(),
    );

    if (alreadyMuted) {
      // unmute
      await Conversation.findByIdAndUpdate(conversation._id, {
        $pull: { mutedBy: { userId } },
      });

      return respond(200, { message: "Đã bật thông báo", muted: false });
    }

    // mute
    await Conversation.findByIdAndUpdate(conversation._id, {
      $push: {
        mutedBy: {
          userId,
          mutedUntil: mutedUntil ? new Date(mutedUntil) : null,
        },
      },
    });

    return respond(200, { message: "Đã tắt thông báo", muted: true });
  } catch (error) {
    console.error("Lỗi khi muteConversation: ", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};

export const getPinnedMessages = async (input) => {
  try {
    const { id } = input.params;

    const messages = await Message.find({
      conversationId: id,
      isPinned: true,
      deletedFor: { $ne: input.user._id },
      ...(input.joinedAt ? { createdAt: { $gte: input.joinedAt } } : {}),
    })
      .sort({ pinnedAt: -1 })
      .lean(); // Tối ưu: Dùng lean()

    return respond(200, messages);
  } catch (error) {
    console.error("Lỗi khi lấy tin nhắn ghim", error);
    return respond(500, { message: "Lỗi hệ thống" });
  }
};
