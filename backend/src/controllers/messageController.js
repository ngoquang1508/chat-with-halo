import * as messageService from "../services/messageService.js";

const handle = (service, getInput, errorMessage) => async (req, res) => {
  try {
    const { status, body } = await service(getInput(req));
    return res.status(status).json(body);
  } catch (error) {
    console.error(errorMessage, error);
    return res.status(500).json({ message: "Lỗi hệ thống" });
  }
};

export const sendDirectMessage = handle(
  messageService.sendDirectMessage,
  req => {
    const { recipientId, content, conversationId, replyTo } = req.body;
    return { recipientId, content, conversationId, replyTo, user: req.user };
  },
  "Lỗi xảy ra khi gửi tin nhắn trực tiếp",
);

export const sendGroupMessage = handle(
  messageService.sendGroupMessage,
  req => {
    const { conversationId, content, replyTo } = req.body;
    return { conversationId, content, replyTo, user: req.user, conversation: req.conversation, joinedAt: req.joinedAt };
  },
  "Lỗi xảy ra khi gửi tin nhắn nhóm",
);

export const pinMessage = handle(
  messageService.pinMessage,
  req => ({ id: req.params.id, userId: req.user._id, conversation: req.conversation }),
  "Lỗi khi ghim tin nhắn",
);

export const unpinMessage = handle(
  messageService.unpinMessage,
  req => ({ id: req.params.id, conversation: req.conversation }),
  "Lỗi khi bỏ ghim tin nhắn",
);

export const hideMessage = handle(
  messageService.hideMessage,
  req => ({ id: req.params.id, userId: req.user._id }),
  "Lỗi khi ẩn tin nhắn",
);

export const recallMessage = handle(
  messageService.recallMessage,
  req => ({ id: req.params.id, userId: req.user._id }),
  "Lỗi khi thu hồi tin nhắn",
);
