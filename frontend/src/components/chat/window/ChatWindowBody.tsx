import { useEffect, useState } from "react";
import { ArrowDown, Loader2 } from "lucide-react";
import type { Message } from "@/types/chat";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import { useChatScroll } from "@/hooks/useChatScroll";
import ChatWelcomeScreen from "./ChatWelcomeScreen";
import MessageItem from "./MessageItem";
import ChatEmptyState from "./ChatEmptyState";
import MessagesLoadingSkeleton from "@/components/skeleton/MessagesLoadingSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

interface ChatWindowBodyProps {
  onPin?: (message: Message) => void;
}

const ChatWindowBody = ({ onPin }: ChatWindowBodyProps) => {
  // Lấy dữ liệu từ store với các selector tối ưu
  const activeConversationId = useChatStore(
    (state) => state.activeConversationId,
  );
  const conversations = useChatStore((state) => state.conversations);
  const convoData = useChatStore((state) =>
    activeConversationId ? state.messages[activeConversationId] : undefined,
  );
  const fetchMessages = useChatStore((state) => state.fetchMessages);
  const fetchMessagesAround = useChatStore(
    (state) => state.fetchMessagesAround,
  );
  const resetToLatestMessages = useChatStore(
    (state) => state.resetToLatestMessages,
  );
  const scrollTargetMessageId = useChatStore(
    (state) => state.scrollTargetMessageId,
  );
  const setScrollTargetMessageId = useChatStore(
    (state) => state.setScrollTargetMessageId,
  );
  const messageLoading = useChatStore((state) => state.messageLoading);
  const { user } = useAuthStore();

  const [lastMessageStatus, setLastMessageStatus] = useState<
    "delivered" | "seen"
  >("delivered");

  const messages = convoData?.items ?? [];
  const hasMore = convoData?.hasMore ?? false;
  const isJumped = convoData?.isJumped ?? false;
  const selectedConvo = conversations.find(
    (c) => c._id === activeConversationId,
  );
  const unreadCount = selectedConvo?.unreadCounts?.[user?._id ?? ""] ?? 0;

  // Cập nhật trạng thái đã xem (seen status) của tin nhắn cuối
  useEffect(() => {
    const lastMessage = selectedConvo?.lastMessage;
    if (!lastMessage) return;
    const seenBy = selectedConvo?.seenBy ?? [];
    setLastMessageStatus(seenBy.length > 0 ? "seen" : "delivered");
  }, [selectedConvo]);

  // Hook quản lý toàn bộ cơ chế cuộn mượt và giữ vị trí cuộn
  const {
    containerRef,
    showScrollBtn,
    scrollToBottom,
    handleScroll,
    handleScrollToMessage,
  } = useChatScroll({
    messagesLength: messages.length,
    activeConversationId,
    unreadCount,
    hasMore,
    messageLoading,
    onLoadMore: () => fetchMessages(activeConversationId ?? undefined),
    scrollTargetMessageId,
    onClearScrollTarget: () => setScrollTargetMessageId(null),
    onJumpToMessage: async (messageId) => {
      if (!activeConversationId) return false;
      const ok = await fetchMessagesAround(activeConversationId, messageId);
      if (ok) {
        setScrollTargetMessageId(messageId);
      }
      return ok;
    },
  });

  if (!selectedConvo) return <ChatWelcomeScreen />;

  if (!messages.length) {
    return selectedConvo.lastMessage && messageLoading ? (
      <MessagesLoadingSkeleton />
    ) : (
      <ChatEmptyState selectedConvo={selectedConvo} />
    );
  }

  return (
    <div className="relative pl-2 pb-2 bg-transparent h-full flex flex-col overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full pr-2 overflow-y-auto overflow-x-hidden beautiful-scrollbar flex flex-col"
      >
        {/* Loading khi cuộn lên đỉnh để tải thêm tin cũ */}
        {hasMore && messageLoading && (
          <div className="flex flex-col gap-2 px-4 py-2">
            {/* Tin nhắn bên trái */}
            <div className="flex items-end gap-1.5 max-w-[70%]">
              <Skeleton className="size-8 shrink-0 rounded-full bg-slate-200 dark:bg-slate-800" />
              <Skeleton className="h-8 w-36 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Tin nhắn bên phải */}
            <div className="flex items-end justify-end self-end max-w-[70%]">
              <Skeleton className="h-8 w-44 rounded-xl bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        )}

        {/* Danh sách tin nhắn */}
        {messages.map((message, index) => (
          <MessageItem
            key={message._id ?? index}
            message={message}
            index={index}
            prevMessage={index > 0 ? messages[index - 1] : undefined}
            selectedConvo={selectedConvo}
            lastMessageStatus={lastMessageStatus}
            onPin={onPin}
            onScrollToMessage={handleScrollToMessage}
            data-message-item
          />
        ))}
      </div>

      {/* Nút cuộn nhanh xuống đáy khung chat */}
      {(showScrollBtn || isJumped) && (
        <button
          onClick={async () => {
            if (isJumped && activeConversationId) {
              await resetToLatestMessages(activeConversationId);
              requestAnimationFrame(() => scrollToBottom("smooth"));
            } else {
              scrollToBottom("smooth");
            }
          }}
          className="absolute bottom-4 left-1/2 -translate-x-1/2 p-2 rounded-full bg-muted/60 backdrop-blur-sm text-muted-foreground hover:bg-muted/80 transition-all cursor-pointer"
          title="Cuộn xuống tin nhắn mới nhất"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};

export default ChatWindowBody;
