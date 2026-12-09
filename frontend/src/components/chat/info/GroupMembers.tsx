
import { UserMinus, UserRoundPlus } from "lucide-react";
import UserAvatar from "@/components/common/UserAvatar";
import type { Participant } from "@/types/chat";

export interface GroupMembersProps {
  participants: Participant[];
  createdBy?: string;
  onAdd: () => void;
  isOwner: boolean;
  busy: boolean;
  onRemove: (participant: Participant) => void;
}

export function GroupMembers({
  participants,
  createdBy,
  onAdd,
  isOwner,
  busy,
  onRemove,
}: GroupMembersProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
        <span className="text-sm">
          Thành viên nhóm ({participants.length})
        </span>

        <button
          type="button"
          onClick={onAdd}
          title="Thêm thành viên"
          className="p-2 rounded-lg cursor-pointer text-slate-500 hover:text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <UserRoundPlus className="size-3.5" />
        </button>
      </div>

      <div className="space-y-1.5 max-h-52 overflow-y-auto beautiful-scrollbar">
        {participants.map((p) => {
          const isGroupCreator = p._id === createdBy;

          return (
            <div key={p._id} className="flex items-center gap-2">
              {/* Thông tin thành viên */}
              <div className="flex-1 min-w-0 flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div className="flex items-center gap-2 min-w-0">
                  <UserAvatar
                    type="chat"
                    name={p.displayName.charAt(0).toUpperCase()}
                    avatarUrl={p.avatarUrl ?? undefined}
                  />

                  <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                    {p.displayName}
                  </span>
                </div>

                <span className="text-xs font-semibold shrink-0">
                  {isGroupCreator ? "Trưởng nhóm" : "Thành viên"}
                </span>
              </div>

              {/* Nút xóa thành viên */}
              {isOwner && !isGroupCreator && (
                <button
                  type="button"
                  title="Xóa thành viên"
                  aria-label={`Xóa ${p.displayName} khỏi nhóm`}
                  disabled={busy}
                  onClick={() => onRemove(p)}
                  className="shrink-0 p-2 rounded-xl text-slate-400 hover:text-destructive hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <UserMinus className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
