
import React, { useEffect, useState } from "react";
import type { Conversation, Message } from "@/types/chat";
import { useAuthStore } from "@/stores/useAuthStore";
import { useSocketStore } from "@/stores/useSocketStore";
import { useChatStore } from "@/stores/useChatStore";
import UserAvatar from "@/components/common/UserAvatar";
import GroupChatAvatar from "@/components/common/GroupChatAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import {
  ChevronLeft,
  Phone,
  Video,
  Search,
  Info,
  Pin,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { UnpinConfirmDialog } from "../../dialogs/UnpinConfirmDialog";

interface ChatHeaderProps {
  chat: Conversation;
  pinnedMessages?: Message[];
  onUnpin?: (messageId: string) => void;
  onScrollToMessage?: (messageId: string) => void;
  isInfoOpen: boolean;
  onToggleInfo: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  chat,
  pinnedMessages = [],
  onUnpin,
  onScrollToMessage,
  isInfoOpen,
  onToggleInfo,
}) => {
  const { user } = useAuthStore();
  const { onlineUsers } = useSocketStore();
  const { setActiveConversation } = useChatStore();

  const [isPinnedListOpen, setIsPinnedListOpen] = useState(false);

  useEffect(() => {
    setIsPinnedListOpen(false);
  }, [chat._id]);

  const isGroup = chat.type === "group";

  const otherUser = isGroup
    ? null
    : chat.participants.find((p) => p._id !== user?._id);

  const title = isGroup
    ? chat.group?.name || "Nhóm trò chuyện"
    : otherUser?.displayName || "Người dùng";

  const isOnline = otherUser
    ? onlineUsers.includes(otherUser._id)
    : false;

  const subtitle = isGroup
    ? `${chat.participants.length} thành viên`
    : isOnline
      ? "Đang hoạt động"
      : "Ngoại tuyến";

  const latestPinned = pinnedMessages[pinnedMessages.length - 1];

  const getSenderName = (senderId: string) => {
    const participant = chat.participants.find(
      (p) => p._id.toString() === senderId.toString(),
    );

    return participant?.displayName ?? "Người dùng";
  };

  const handleScrollToPinned = (messageId: string) => {
    onScrollToMessage?.(messageId);
    setIsPinnedListOpen(false);
  };

  return (
    <div className="sticky top-0 z-20 flex flex-col bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800">
      {/* Thanh Header chính */}
      <div className="flex items-center justify-between px-3 md:px-5 py-3 gap-2">
        {/* Nút quay lại và thông tin người nhận */}
        <div className="flex items-center gap-2 min-w-0">
          {/* Nút Back trên Mobile */}
          <button
            type="button"
            onClick={() => setActiveConversation(null)}
            className="md:hidden flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 p-1 -ml-1 rounded-xl transition-colors"
          >
            <ChevronLeft className="size-5" />
            <span className="text-xs font-semibold hidden sm:inline">
              Trở lại
            </span>
          </button>

          {/* Avatar */}
          <div
            className="relative flex-shrink-0 cursor-pointer"
            onClick={onToggleInfo}
          >
            {isGroup ? (
              <>
                <div className="hidden sm:block">
                  <GroupChatAvatar
                  participants={chat.participants}
                  type="chat"
                  />
                </div>
                <div className="sm:hidden">
                  <GroupChatAvatar
                  participants={chat.participants}
                  type="sidebar"
                  />
                </div>
              </>
            ) : (
              <div className="relative">
                <UserAvatar
                  type="chat"
                  name={title}
                  avatarUrl={otherUser?.avatarUrl ?? undefined}
                />
                <StatusBadge status={isOnline ? "online" : "offline"} />
              </div>
            )}
          </div>

          {/* Tên và trạng thái hoạt động */}
          <div
            className="flex flex-col min-w-0 cursor-pointer"
            onClick={onToggleInfo}
          >
            <div className="flex items-center gap-1.5">
              <h2 className="font-bold text-sm md:text-base text-slate-900 dark:text-white truncate">
                {title}
              </h2>
            </div>

            <p className="text-[11px] md:text-xs text-slate-500 dark:text-slate-400 truncate">
              {subtitle}
            </p>
          </div>
        </div>

        {/* Cụm nút công cụ */}
        <div className="flex items-center gap-1 md:gap-1.5 flex-shrink-0">
          {/* Tìm kiếm */}
          <button
            type="button"
            onClick={() =>
              toast.info("Tìm kiếm tin nhắn đang được phát triển")
            }
            title="Tìm kiếm trong cuộc trò chuyện"
            className="size-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Search className="size-4.5" />
          </button>

          {/* Gọi thoại */}
          <button
            type="button"
            onClick={() =>
              toast.info("Tính năng cuộc gọi thoại sắp ra mắt!")
            }
            title="Cuộc gọi thoại"
            className="size-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Phone className="size-4.5" />
          </button>

          {/* Gọi video */}
          <button
            type="button"
            onClick={() =>
              toast.info("Tính năng cuộc gọi video sắp ra mắt!")
            }
            title="Cuộc gọi video"
            className="size-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Video className="size-4.5" />
          </button>

          {/* Toggle Info Panel */}
          <button
            type="button"
            onClick={onToggleInfo}
            title="Thông tin hội thoại"
            className={`size-9 rounded-xl flex items-center justify-center transition-all ${
              isInfoOpen
                ? "bg-indigo-50 dark:bg-indigo-950/60 text-[#5865F2] font-semibold"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Info className="size-4.5" />
          </button>
        </div>
      </div>

      {/* Khu vực tin nhắn ghim */}
      {latestPinned && (
        <div className="border-t border-slate-100 dark:border-slate-800">
          {/* Tin nhắn ghim mới nhất */}
          <div className="px-4 py-2 flex items-center justify-between gap-2 text-xs hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors">
            {/* Toàn bộ khu vực bên trái đều có thể click */}
            <div
              className="flex items-center gap-2 flex-1 min-w-0 self-stretch cursor-pointer"
              onClick={() => handleScrollToPinned(latestPinned._id)}
            >
              <Pin className="size-3.5 text-[#5865F2] flex-shrink-0" />

              <span className="font-semibold text-slate-700 dark:text-slate-300 flex-shrink-0">
                {getSenderName(latestPinned.senderId)}:
              </span>

              <span className="text-slate-500 dark:text-slate-400 truncate">
                {latestPinned.content || "[Hình ảnh/Tệp]"}
              </span>
            </div>

            {/* Các nút chức năng */}
            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
              {/* Nút mở rộng danh sách */}
              {pinnedMessages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setIsPinnedListOpen((prev) => !prev)
                  }
                  className="border px-2 py-1 text-[11px] text-[#5865F2] font-medium rounded-sm flex items-center gap-0.5 cursor-pointer"
                >
                  <span>
                    +{pinnedMessages.length - 1} khác
                  </span>

                  {isPinnedListOpen ? (
                    <ChevronUp className="size-3" />
                  ) : (
                    <ChevronDown className="size-3" />
                  )}
                </button>
              )}

              {/* Bỏ ghim tin nhắn mới nhất */}
              {onUnpin && (
                <UnpinConfirmDialog
                  onConfirm={() => onUnpin(latestPinned._id)}
                >
                  <button
                    type="button"
                    onClick={(e) => e.stopPropagation()}
                    className="p-1 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                    title="Bỏ ghim"
                  >
                    <X className="size-3.5" />
                  </button>
                </UnpinConfirmDialog>
              )}
            </div>
          </div>

          {/* Danh sách tin nhắn ghim mở rộng */}
          {pinnedMessages.length > 1 && (
            <div
              className={`
                grid
                transition-[grid-template-rows,opacity]
                duration-300 ease-in-out
                ${
                  isPinnedListOpen
                    ? "grid-rows-[1fr] opacity-100"
                    : "grid-rows-[0fr] opacity-0"
                }
              `}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="max-h-56 overflow-y-auto border-t border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 divide-y divide-slate-100 dark:divide-slate-800/80">
                  {/* Không render lại tin nhắn mới nhất */}
                  {pinnedMessages
                    .slice(0, -1)
                    .reverse()
                    .map((pinnedMessage) => (
                      <div
                        key={pinnedMessage._id}
                        onClick={() =>
                          handleScrollToPinned(pinnedMessage._id)
                        }
                        className="px-4 py-2 flex items-center justify-between gap-2 text-xs hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Pin className="size-3.5 text-[#5865F2] flex-shrink-0" />

                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex-shrink-0">
                            {getSenderName(pinnedMessage.senderId)}:
                          </span>

                          <span className="text-slate-500 dark:text-slate-400 truncate">
                            {pinnedMessage.content || "[Hình ảnh/Tệp]"}
                          </span>
                        </div>

                        {/* Bỏ ghim từng tin nhắn */}
                        {onUnpin && (
                          <UnpinConfirmDialog
                            onConfirm={() => onUnpin(pinnedMessage._id)}
                          >
                            <button
                              type="button"
                              onClick={(e) => e.stopPropagation()}
                              className="flex shrink-0 cursor-pointer items-center justify-center p-1 text-slate-400 transition-colors hover:text-rose-500"
                              title="Bỏ ghim"
                            >
                              <X className="size-3.5" />
                            </button>
                          </UnpinConfirmDialog>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
