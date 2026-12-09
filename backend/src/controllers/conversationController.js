import * as conversationService from "../services/conversationService.js";

const handler = (service) => async (req, res) => {
  const { status, body } = await service({
    body: req.body,
    params: req.params,
    query: req.query,
    user: req.user,
    joinedAt: req.joinedAt,
  });
  return res.status(status).json(body);
};

export const createConversation = handler(conversationService.createConversation);
export const getConversations = handler(conversationService.getConversations);
export const getGroups = handler(conversationService.getGroups);
export const reopenGroup = handler(conversationService.reopenGroup);
export const getConversationById = handler(conversationService.getConversationById);
export const getMessages = handler(conversationService.getMessages);
export const getMessagesAround = handler(conversationService.getMessagesAround);
export const markAsSeen = handler(conversationService.markAsSeen);
export const hideConversation = handler(conversationService.hideConversation);
export const leaveConversation = handler(conversationService.leaveConversation);
export const muteConversation = handler(conversationService.muteConversation);
export const getPinnedMessages = handler(conversationService.getPinnedMessages);
