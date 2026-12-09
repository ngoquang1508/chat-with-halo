import React, { useEffect, useState } from "react";
import type { Conversation } from "@/types/chat";
import { Check, Pencil, X } from "lucide-react";
import UserAvatar from "@/components/common/UserAvatar";
import GroupChatAvatar from "@/components/common/GroupChatAvatar";
import { Button } from "@/components/ui/button";
import { chatService } from "@/services/chatService";

export interface ConversationProfileProps {
  conversation: Conversation;
  userId: string;
  onlineUsers: string[];
  busy: boolean;
  runGroupAction: (action: () => Promise<void>, success: string, refresh?: boolean) => Promise<boolean>;
}

export const ConversationProfile: React.FC<ConversationProfileProps> = ({
  conversation,
  userId,
  onlineUsers,
  busy,
  runGroupAction,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(conversation.group?.name ?? "");

  useEffect(() => {
    setEditingName(false);
  }, [conversation._id]);

  const isGroup = conversation.type === "group";
  const isOwner = conversation.group?.createdBy === userId;
  const otherUser = isGroup
    ? null
    : conversation.participants.find((p) => p._id !== userId);
  const convoName = isGroup
    ? conversation.group?.name || "Nhóm trò chuyện"
    : otherUser?.displayName || "Người dùng";
  const isOnline = otherUser ? onlineUsers.includes(otherUser._id) : false;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative mb-3 group">
          {isGroup
              ? <>
                  <GroupChatAvatar
                    type="sidebar"
                    participants={conversation.participants}
                  />
                </>
              : <>
                  <UserAvatar
                    type="sidebar"
                    name={convoName.slice(0, 2).toUpperCase()}
                    avatarUrl={otherUser?.avatarUrl || undefined}
                  />
                </>}
        {/* Dot online */}
        {isOnline && (
          <span className="absolute bottom-1 right-1 size-4 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
        )}
      </div>

      {/* Tên conversation */}
      {isGroup && isOwner && editingName ? (
        <form
          className="w-full flex flex-col items-center gap-2.5 mb-1"
          onSubmit={async (event) => {
            event.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            if (trimmed === convoName) {
              setEditingName(false);
              return;
            }
            if (await runGroupAction(() => chatService.renameGroup(conversation._id, trimmed), "Đã đổi tên nhóm")) {
              setEditingName(false);
            }
          }}
        >
          <div className="relative w-full flex items-center gap-2">
            <input
              autoFocus
              aria-label="Tên nhóm"
              placeholder="Nhập tên nhóm..."
              className="w-full min-w-0 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2 text-center text-sm font-semibold text-slate-900 dark:text-slate-100 placeholder:text-slate-400 outline-none transition-all focus:border-[#5865F2] focus:bg-white dark:focus:bg-slate-800 focus:ring-[#5865F2]/20 disabled:opacity-50"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={100}
              disabled={busy}
            />
          <div className="flex items-center justify-center gap-2">
            <Button
              type="submit"
              size="sm"
              disabled={busy || !name.trim()}
              className="h-8 rounded-lg px-3.5 text-xs font-medium bg-[#5865F2] hover:bg-[#4752C4] text-white shadow-xs transition-colors cursor-pointer"
            >
              <Check className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() => setEditingName(false)}
              className="h-8 rounded-lg px-3.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="size-3.5" />
            </Button>
          </div>
          </div>

        </form>
      ) : (
        <div className="flex min-w-0 items-center justify-center gap-1.5 mb-1 max-w-full px-2">
          <h4 className="min-w-0 break-words font-bold text-base text-slate-900 dark:text-white">
            {convoName}
          </h4>
          {isGroup && isOwner && (
            <button
              type="button"
              aria-label="Sửa tên nhóm"
              title="Đổi tên nhóm"
              className="shrink-0 size-7 rounded-full flex items-center justify-center text-slate-400 hover:text-[#5865F2] hover:bg-indigo-50 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-400 transition-colors cursor-pointer"
              onClick={() => { setName(convoName); setEditingName(true); }}
            >
              <Pencil className="size-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
