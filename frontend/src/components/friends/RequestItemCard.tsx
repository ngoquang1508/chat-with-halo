import React from "react";
import { Clock } from "lucide-react";
import UserAvatar from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { formatOnlineTime } from "@/lib/utils";
import type { FriendRequest } from "@/types/user";

export interface RequestItemCardProps {
  request: FriendRequest;
  isBusy: boolean;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}

export const RequestItemCard: React.FC<RequestItemCardProps> = ({
  request,
  isBusy,
  onAccept,
  onDecline,
}) => {
  const sender = request.from;
  if (!sender) return null;

  const timeSinceRequest = formatOnlineTime(new Date(request.createdAt));
  const isAccepted = request.status === "accepted";

  return (
    <div className="flex flex-col justify-between gap-3.5 p-4 rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-shadow">
      <div className="flex items-start gap-3 min-w-0">
        <UserAvatar
          type="sidebar"
          name={sender.displayName}
          avatarUrl={sender.avatarUrl}
        />

        <div className="min-w-0 flex-1">
          <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
            {sender.displayName}
          </p>

          <p className="text-[12px] text-slate-900/50 dark:text-white/50 truncate">
            @{sender.username}
          </p>

          {sender.bio && (
            <p className="italic text-[12px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
              "{sender.bio}"
            </p>
          )}
        </div>

        <div className="relative group shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/70 dark:border-slate-700/70 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <Clock className="size-3 text-slate-400 dark:text-slate-500" />
            <span>{timeSinceRequest}</span>
          </span>

          <div className="pointer-events-none absolute right-0 top-full mt-1.5 z-20 invisible opacity-0 translate-y-1 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 whitespace-nowrap rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-[11px] font-medium px-2.5 py-1 shadow-lg">
            Đã gửi {timeSinceRequest} trước
          </div>
        </div>
      </div>

      {isAccepted ? (
        <span className="flex h-9 w-full items-center justify-center rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
          Hai bạn đã là bạn bè
        </span>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button
            type="button"
            disabled={isBusy}
            onClick={() => onAccept(request._id)}
            className="h-9 rounded-xl bg-[#5865F2] hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
          >
            Xác nhận
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isBusy}
            onClick={() => onDecline(request._id)}
            className="h-9 rounded-xl border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 text-xs font-semibold cursor-pointer"
          >
            Từ chối
          </Button>
        </div>
      )}
    </div>
  );
};

export default RequestItemCard;
