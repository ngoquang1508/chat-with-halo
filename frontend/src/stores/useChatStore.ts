
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { toast } from "sonner";

import { chatService } from "@/services/chatService";
import type { ChatState } from "@/types/store";
import type { Conversation, Message } from "@/types/chat";

import { useAuthStore } from "./useAuthStore";
import { useSocketStore } from "./useSocketStore";

// Các request tải tin nhắn có thể chạy đồng thời.
let messageRequestCount = 0;
const revokedGroups = new Set<string>();
const groupVersions = new Map<string, number>();
const invalidateGroup = (id: string) => groupVersions.set(id, (groupVersions.get(id) ?? 0) + 1);

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => {
      // Quản lý trạng thái loading khi có nhiều request đồng thời.
      const startMessageRequest = () => {
        messageRequestCount += 1;
        set({ messageLoading: true });
      };

      const endMessageRequest = () => {
        messageRequestCount = Math.max(0, messageRequestCount - 1);
        set({ messageLoading: messageRequestCount > 0 });
      };

      // Xử lý isOwn cho danh sách tin nhắn.
      const processMessages = (messages: Message[]) => {
        const { user } = useAuthStore.getState();

        return messages.map((message) => ({
          ...message,
          isOwn: message.senderId === user?._id,
        }));
      };

      // Sắp xếp cuộc trò chuyện theo thời gian tin nhắn cuối.
      const sortConversations = (conversations: Conversation[]) => {
        return [...conversations].sort(
          (a, b) =>
            new Date(b.lastMessageAt).getTime() -
            new Date(a.lastMessageAt).getTime(),
        );
      };

      return {
        conversations: [],
        messages: {},

        activeConversationId: null,
        convoLoading: false,
        messageLoading: false,
        pinnedMessages: [],
        loading: false,
        replyingTo: null,
        scrollTargetMessageId: null,

        // ==========================================
        // STATE
        // ==========================================

        setActiveConversation: (id) =>
          set({
            activeConversationId: id,
            scrollTargetMessageId: null,
          }),

        setScrollTargetMessageId: (id) =>
          set({ scrollTargetMessageId: id }),

        reset: () => {
          messageRequestCount = 0;
          revokedGroups.clear();

          set({
            conversations: [],
            messages: {},
            activeConversationId: null,
            convoLoading: false,
            messageLoading: false,
            pinnedMessages: [],
            loading: false,
            replyingTo: null,
            scrollTargetMessageId: null,
          });
        },

        setReplyingTo: (message) =>
          set({ replyingTo: message }),

        // ==========================================
        // CONVERSATIONS
        // ==========================================

        fetchConversationById: async (convoId) => {
          const version = groupVersions.get(convoId) ?? 0;
          try {
            const conversation =
              await chatService.fetchConversationById(convoId);

            if (revokedGroups.has(convoId) || version !== (groupVersions.get(convoId) ?? 0)) return;
            set((state) => {
              const exists = state.conversations.some(
                (item) => item._id === conversation._id,
              );

              const previous = state.conversations.find((item) => item._id === convoId);
              const userId = useAuthStore.getState().user?._id;
              const oldJoin = previous?.participants.find((p) => p._id === userId)?.joinedAt;
              const newJoin = conversation.participants.find((p: { _id: string }) => p._id === userId)?.joinedAt;
              const changed = conversation.type === "group" && (!previous || (!!oldJoin && !!newJoin && oldJoin !== newJoin));
              const messages = { ...state.messages };
              if (changed) { delete messages[convoId]; invalidateGroup(convoId); }
              return {
                ...(changed ? { messages, ...(state.activeConversationId === convoId ? { ...(previous ? { activeConversationId: null } : {}), pinnedMessages: [], replyingTo: null, scrollTargetMessageId: null } : {}) } : {}),
                conversations: exists
                  ? state.conversations.map((item) =>
                      item._id === conversation._id
                        ? conversation
                        : item,
                    )
                  : [conversation, ...state.conversations],
              };
            });
          } catch (error) {
            console.error("Lỗi khi fetchConversationById:", error);
            throw error;
          }
        },

        fetchConversations: async () => {
          try {
            set({ convoLoading: true });

            const versionsAtFetch = new Map(groupVersions);
            const revokedAtFetch = new Set(revokedGroups);
            const { conversations } =
              await chatService.fetchConversations();
            for (const item of conversations) {
              if (revokedAtFetch.has(item._id) && (versionsAtFetch.get(item._id) ?? 0) === (groupVersions.get(item._id) ?? 0)) revokedGroups.delete(item._id);
            }
            set((state) => {
              const userId = useAuthStore.getState().user?._id;
              const messages = { ...state.messages };
              let clearActive = false;
              const result = conversations.filter((item) => !revokedGroups.has(item._id) && (versionsAtFetch.get(item._id) ?? 0) === (groupVersions.get(item._id) ?? 0));
              for (const item of result) {
                const previous = state.conversations.find((c) => c._id === item._id);
                const oldJoin = previous?.participants.find((p) => p._id === userId)?.joinedAt;
                const newJoin = item.participants.find((p) => p._id === userId)?.joinedAt;
                if (item.type === "group" && (!previous || (oldJoin && newJoin && oldJoin !== newJoin))) {
                  delete messages[item._id];
                  invalidateGroup(item._id);
                  if (state.activeConversationId === item._id) clearActive = true;
                }
              }
              for (const item of state.conversations) {
                if (!revokedGroups.has(item._id) && (versionsAtFetch.get(item._id) ?? 0) !== (groupVersions.get(item._id) ?? 0) && !result.some((c) => c._id === item._id)) result.push(item);
              }
              return { conversations: result, messages, ...(clearActive ? { activeConversationId: null, pinnedMessages: [], replyingTo: null, scrollTargetMessageId: null } : {}) };
            });
          } catch (error) {
            console.error("Lỗi khi fetchConversations:", error);
            throw error;
          } finally {
            set({ convoLoading: false });
          }
        },

        // ==========================================
        // MESSAGES
        // ==========================================

        fetchMessages: async (conversationId) => {
          const convoId =
            conversationId ?? get().activeConversationId;

          if (!convoId) return;
          const version = groupVersions.get(convoId) ?? 0;

          const current = get().messages[convoId];

          // Không tải lại nếu đã tải hết tin nhắn.
          if (current && current.nextCursor === null) return;

          const nextCursor = current?.nextCursor ?? "";

          startMessageRequest();

          try {
            const { messages: fetched, cursor } =
              await chatService.fetchMessages(convoId, nextCursor);

            const processed = processMessages(fetched);
            if (revokedGroups.has(convoId) || version !== (groupVersions.get(convoId) ?? 0)) return;

            set((state) => {
              const previous =
                state.messages[convoId]?.items ?? [];

              // Deduplicate tin nhắn bằng Map: O(N).
              const messageMap = new Map<string, Message>();

              for (const message of processed) {
                messageMap.set(message._id, message);
              }

              // Ưu tiên dữ liệu đã có trong state.
              for (const message of previous) {
                messageMap.set(message._id, message);
              }

              return {
                messages: {
                  ...state.messages,
                  [convoId]: {
                    items: Array.from(messageMap.values()),
                    hasMore: !!cursor,
                    nextCursor: cursor ?? null,
                    isJumped:
                      state.messages[convoId]?.isJumped ?? false,
                  },
                },
              };
            });
          } catch (error) {
            console.error("Lỗi khi fetchMessages:", error);
            throw error;
          } finally {
            endMessageRequest();
          }
        },

        fetchMessagesAround: async (conversationId, messageId) => {
          const version = groupVersions.get(conversationId) ?? 0;
          startMessageRequest();

          try {
            const {
              messages,
              cursor,
              hasMoreAfter,
            } = await chatService.fetchMessagesAround(
              conversationId,
              messageId,
            );

            const processed = processMessages(messages);
            if (revokedGroups.has(conversationId) || version !== (groupVersions.get(conversationId) ?? 0)) return false;

            set((state) => ({
              messages: {
                ...state.messages,
                [conversationId]: {
                  items: processed,
                  hasMore: !!cursor,
                  nextCursor: cursor ?? null,
                  isJumped: !!hasMoreAfter,
                },
              },
            }));

            return true;
          } catch (error) {
            console.error("Lỗi khi fetchMessagesAround:", error);
            return false;
          } finally {
            endMessageRequest();
          }
        },

        resetToLatestMessages: async (conversationId) => {
          const version = groupVersions.get(conversationId) ?? 0;
          startMessageRequest();

          try {
            const { messages, cursor } =
              await chatService.fetchMessages(conversationId, "");

            const processed = processMessages(messages);
            if (revokedGroups.has(conversationId) || version !== (groupVersions.get(conversationId) ?? 0)) return;

            set((state) => ({
              messages: {
                ...state.messages,
                [conversationId]: {
                  items: processed,
                  hasMore: !!cursor,
                  nextCursor: cursor ?? null,
                  isJumped: false,
                },
              },
            }));
          } catch (error) {
            console.error("Lỗi khi resetToLatestMessages:", error);
            throw error;
          } finally {
            endMessageRequest();
          }
        },

        // ==========================================
        // SEND MESSAGES
        // ==========================================

        sendDirectMessage: async (
          recipientId,
          content,
          imgUrl,
          replyTo,
        ) => {
          const conversationId = get().activeConversationId;

          try {
            await chatService.sendDirectMessage(
              recipientId,
              content,
              imgUrl,
              conversationId ?? undefined,
              replyTo,
            );

            set((state) => ({
              conversations: state.conversations.map((conversation) =>
                conversation._id === conversationId
                  ? { ...conversation, seenBy: [] }
                  : conversation,
              ),
              replyingTo: null,
            }));
          } catch (error) {
            console.error("Lỗi khi gửi direct message:", error);
            throw error;
          }
        },

        sendGroupMessage: async (
          conversationId,
          content,
          imgUrl,
          replyTo,
        ) => {
          try {
            await chatService.sendGroupMessage(
              conversationId,
              content,
              imgUrl,
              replyTo,
            );

            set((state) => ({
              conversations: state.conversations.map((conversation) =>
                conversation._id === conversationId
                  ? { ...conversation, seenBy: [] }
                  : conversation,
              ),
              replyingTo: null,
            }));
          } catch (error) {
            console.error("Lỗi khi gửi group message:", error);
            throw error;
          }
        },

        // ==========================================
        // MESSAGE SOCKET / STATE
        // ==========================================

        addMessage: (message) => {
          const processed = processMessages([message])[0];
          const conversationId = processed.conversationId;
          if (revokedGroups.has(conversationId)) return;

          set((state) => {
            const current = state.messages[conversationId];

            // Không thêm tin nhắn khi đang xem kết quả jump.
            if (current?.isJumped) return state;

            const previous = current?.items ?? [];

            // Tránh thêm tin nhắn trùng.
            if (previous.some((item) => item._id === processed._id)) {
              return state;
            }

            return {
              messages: {
                ...state.messages,
                [conversationId]: {
                  items: [...previous, processed],
                  hasMore: current?.hasMore ?? true,
                  nextCursor: current?.nextCursor,
                  isJumped: current?.isJumped ?? false,
                },
              },
            };
          });
        },

        // ==========================================
        // UPDATE CONVERSATION
        // ==========================================

        updateConversation: (conversation) => {
          set((state) => ({
            conversations: sortConversations(
              state.conversations.map((item) =>
                item._id === conversation._id
                  ? { ...item, ...conversation }
                  : item,
              ),
            ),
          }));
        },

        addConvo: (conversation) => {
          if (conversation.type === "group") {
            revokedGroups.delete(conversation._id);
            invalidateGroup(conversation._id);
          }
          set((state) => {
            const exists = state.conversations.some(
              (item) => item._id === conversation._id,
            );

            return {
              conversations: exists
                ? state.conversations.map((item) =>
                    item._id === conversation._id
                      ? { ...item, ...conversation }
                      : item,
                  )
                : [conversation, ...state.conversations],
              activeConversationId: conversation._id,
            };
          });
        },

        markAsSeen: async () => {
          try {
            const { user } = useAuthStore.getState();
            const { activeConversationId, conversations } = get();

            if (!activeConversationId || !user) return;

            const conversation = conversations.find(
              (item) => item._id === activeConversationId,
            );

            if (!conversation) return;

            if ((conversation.unreadCounts?.[user._id] ?? 0) === 0) {
              return;
            }

            await chatService.markAsSeen(activeConversationId);

            set((state) => ({
              conversations: state.conversations.map((item) =>
                item._id === activeConversationId
                  ? {
                      ...item,
                      unreadCounts: {
                        ...item.unreadCounts,
                        [user._id]: 0,
                      },
                    }
                  : item,
              ),
            }));
          } catch (error) {
            console.error("Lỗi khi markAsSeen:", error);
          }
        },

        // ==========================================
        // CREATE CONVERSATION
        // ==========================================

        createConversation: async (type, name, memberIds) => {
          try {
            set({ loading: true });

            const conversation =
              await chatService.createConversation(
                type,
                name,
                memberIds,
              );

            // Upsert conversation và đặt làm active.
            get().addConvo(conversation);

            useSocketStore
              .getState()
              .socket?.emit(
                "join-conversation",
                conversation._id,
              );

            return conversation;
          } catch (error) {
            console.error("Lỗi khi createConversation:", error);
            throw error;
          } finally {
            set({ loading: false });
          }
        },

        // ==========================================
        // HIDE / LEAVE CONVERSATION
        // ==========================================

        hideConversation: async (conversationId) => {
          try {
            set({ loading: true });

            await chatService.hideConversation(conversationId);
            invalidateGroup(conversationId);

            set((state) => {
              const messages = { ...state.messages };
              delete messages[conversationId];
              return {
              messages,
              ...(state.activeConversationId === conversationId ? { pinnedMessages: [], replyingTo: null, scrollTargetMessageId: null } : {}),
              conversations: state.conversations.filter(
                (item) => item._id !== conversationId,
              ),
              activeConversationId:
                state.activeConversationId === conversationId
                  ? null
                  : state.activeConversationId,
              };
            });

            toast.success("Đã ẩn đoạn chat");
          } catch (error) {
            console.error("Lỗi khi hideConversation:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          } finally {
            set({ loading: false });
          }
        },

        restoreGroupAccess: (conversationId) => {
          revokedGroups.delete(conversationId);
          invalidateGroup(conversationId);
          set((state) => {
            const messages = { ...state.messages };
            delete messages[conversationId];
            return { messages, ...(state.activeConversationId === conversationId ? { activeConversationId: null, pinnedMessages: [], replyingTo: null, scrollTargetMessageId: null } : {}) };
          });
        },

        removeGroupAccess: (conversationId) => {
          revokedGroups.add(conversationId);
          invalidateGroup(conversationId);
          set((state) => {
            const messages = { ...state.messages };
            delete messages[conversationId];
            const active = state.activeConversationId === conversationId;
            return {
              conversations: state.conversations.filter((item) => item._id !== conversationId),
              messages,
              ...(active ? { activeConversationId: null, pinnedMessages: [], replyingTo: null, scrollTargetMessageId: null } : {}),
            };
          });
        },

        leaveConversation: async (conversationId) => {
          try {
            set({ loading: true });

            await chatService.leaveConversation(conversationId);
            get().removeGroupAccess(conversationId);
          } catch (error) {
            console.error("Lỗi khi leaveConversation:", error);
            throw error;
          } finally {
            set({ loading: false });
          }
        },

        // ==========================================
        // MUTE CONVERSATION
        // ==========================================

        muteConversation: async (conversationId, mutedUntil = null) => {
          try {
            set({ loading: true });

            const { muted } = await chatService.muteConversation(
              conversationId,
              mutedUntil,
            );

            const { user } = useAuthStore.getState();

            if (!user) return;

            set((state) => ({
              conversations: state.conversations.map((conversation) => {
                if (conversation._id !== conversationId) {
                  return conversation;
                }

                const currentMutedBy = (
                  conversation.mutedBy ?? []
                ).filter((item) => item.userId !== user._id);

                return {
                  ...conversation,
                  mutedBy: muted
                    ? [
                        ...currentMutedBy,
                        {
                          userId: user._id,
                          mutedUntil: mutedUntil?.toISOString() ?? null,
                        },
                      ]
                    : currentMutedBy,
                };
              }),
            }));

            toast.success(
              muted ? "Đã tắt thông báo" : "Đã bật thông báo",
            );
          } catch (error) {
            console.error("Lỗi khi muteConversation:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          } finally {
            set({ loading: false });
          }
        },

        // ==========================================
        // PINNED MESSAGES
        // ==========================================

        fetchPinnedMessages: async (conversationId) => {
          const version = groupVersions.get(conversationId) ?? 0;
          try {
            const messages =
              await chatService.getPinnedMessages(conversationId);

            if (!revokedGroups.has(conversationId) && version === (groupVersions.get(conversationId) ?? 0) && get().activeConversationId === conversationId) set({ pinnedMessages: messages });
          } catch (error) {
            console.error("Lỗi khi fetchPinnedMessages:", error);
            set({ pinnedMessages: [] });
          }
        },

        pinMessage: async (message) => {
          try {
            const alreadyPinned = get().pinnedMessages.some(
              (item) => item._id === message._id,
            );

            if (alreadyPinned) {
              toast.info("Tin nhắn này đã được ghim rồi.");
              return;
            }

            await chatService.pinMessage(message._id);

            toast.success("Ghim tin nhắn thành công!");
          } catch (error) {
            console.error("Lỗi khi pinMessage:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          }
        },

        unpinMessage: async (messageId) => {
          try {
            await chatService.unpinMessage(messageId);

            toast.success("Bỏ ghim tin nhắn thành công!");
          } catch (error) {
            console.error("Lỗi khi unpinMessage:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          }
        },

        // ==========================================
        // HIDE MESSAGE
        // ==========================================

        hideMessage: async (messageId, conversationId) => {
          try {
            await chatService.hideMessage(messageId);

            set((state) => {
              const current = state.messages[conversationId];

              if (!current) return state;

              return {
                messages: {
                  ...state.messages,
                  [conversationId]: {
                    ...current,
                    items: current.items.filter(
                      (item) => item._id !== messageId,
                    ),
                  },
                },
              };
            });
          } catch (error) {
            console.error("Lỗi khi hideMessage:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          }
        },

        // ==========================================
        // RECALL MESSAGE
        // ==========================================

        recallMessage: async (messageId) => {
          try {
            await chatService.recallMessage(messageId);

            set((state) => {
              const updatedMessages = { ...state.messages };
              const updatedConversations = [...state.conversations];

              for (const conversationId in updatedMessages) {
                const current = updatedMessages[conversationId];

                const exists = current.items.some(
                  (item) => item._id === messageId,
                );

                if (!exists) continue;

                updatedMessages[conversationId] = {
                  ...current,
                  items: current.items.map((item) =>
                    item._id === messageId
                      ? {
                          ...item,
                          isRecalled: true,
                          content: null,
                        }
                      : item,
                  ),
                };

                const index = updatedConversations.findIndex(
                  (item) => item._id === conversationId,
                );

                if (index !== -1) {
                  const conversation = updatedConversations[index];

                  if (conversation.lastMessage?._id === messageId) {
                    updatedConversations[index] = {
                      ...conversation,
                      lastMessage: {
                        ...conversation.lastMessage,
                        content: null,
                        isRecalled: true,
                      },
                    };
                  }
                }

                break;
              }

              return {
                messages: updatedMessages,
                conversations: updatedConversations,
              };
            });
          } catch (error) {
            console.error("Lỗi khi recallMessage:", error);
            toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
          }
        },
      };
    },
    {
      name: "chat-storage",

      partialize: (state) => ({
        conversations: state.conversations,
      }),
    },
  ),
);
