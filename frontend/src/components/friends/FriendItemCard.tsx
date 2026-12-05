import React from "react";
import { MessageCircleMore } from "lucide-react";
import UserAvatar from "@/components/common/UserAvatar";
import StatusBadge from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import type { Friend } from "@/types/user";

export interface FriendItemCardProps {
  friend: Friend;
  isOnline: boolean;
  onOpenChat: (id: string) => void;
}

export const FriendItemCard: React.FC<FriendItemCardProps> = ({
  friend,
  isOnline,
  onOpenChat,
}) => (
  <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/70 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <div className="relative shrink-0">
        <UserAvatar
          type="sidebar"
          name={friend.displayName}
          avatarUrl={friend.avatarUrl}
        />
        <StatusBadge status={isOnline ? "online" : "offline"} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
          {friend.displayName}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
          {friend.bio || ""}
        </p>
      </div>
    </div>

    <Button
      type="button"
      variant="ghost"
      onClick={() => onOpenChat(friend._id)}
      className="h-9 px-3 rounded-xl bg-indigo-50 hover:bg-[#5865F2] text-[#5865F2] hover:text-white dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-[#5865F2] dark:hover:text-white text-xs font-semibold shrink-0 transition-colors cursor-pointer"
    >
      <MessageCircleMore className="size-3.5" />
      <span className="hidden sm:inline">Nhắn tin</span>
    </Button>
  </div>
);

export default FriendItemCard;
