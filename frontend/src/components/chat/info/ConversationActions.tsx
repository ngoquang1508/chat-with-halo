import { Ban, Bell, BellOff, ChevronRight, LogOut, Palette, Pin, Trash2 } from "lucide-react";
import { LeaveGroupConfirmDialog } from "@/components/dialogs/LeaveGroupConfirmDialog";
import { Button } from "@/components/ui/button";

export interface ConversationActionsProps {
  isConvoMuted: boolean;
  isGroup: boolean;
  isOwner: boolean;
  busy: boolean;
  onMuteClick: () => void;
  onPinClick: () => void;
  onHideClick: () => void;
  onThemeClick: () => void;
  onDisbandClick: () => void;
  onLeaveConfirm: () => void;
}

export function ConversationActions({
  isConvoMuted,
  isGroup,
  isOwner,
  busy,
  onMuteClick,
  onPinClick,
  onHideClick,
  onThemeClick,
  onDisbandClick,
  onLeaveConfirm,
}: ConversationActionsProps) {
  return (
    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
        <span className="text-sm">
          Cài đặt nhóm chat
        </span>
      </div>
      <button
        type="button"
        onClick={onMuteClick}
        className="flex items-center justify-between w-full p-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
      >
        <span className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          {isConvoMuted ? <BellOff className="size-4 text-slate-400" /> : <Bell className="size-4 text-slate-400" />}
          Thông báo
        </span>
        <ChevronRight className="size-4 text-slate-400" />
      </button>
      <button
        type="button"
        onClick={onPinClick}
        className="flex items-center justify-between w-full p-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
      >
        <span className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          <Pin className="size-4 text-slate-400" />
          Ghim tin
        </span>
        <ChevronRight className="size-4 text-slate-400" />
      </button>
      <button
        type="button"
        onClick={onHideClick}
        className="flex items-center justify-between w-full p-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
      >
        <span className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          <Ban className="size-4 text-slate-400" />
          Ẩn
        </span>
        <ChevronRight className="size-4 text-slate-400" />
      </button>
      <button
        type="button"
        onClick={onThemeClick}
        className="flex items-center justify-between w-full p-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          <Palette className="size-4 text-slate-400" />
          <span>Đổi chủ đề đoạn chat</span>
        </div>
        <ChevronRight className="size-4 text-slate-400" />
      </button>

      {isGroup && (isOwner ?
        <Button
          type="button"
          variant="destructive"
          disabled={busy}
          className="flex items-center justify-between w-full p-3 rounded-[5px] transition-colors cursor-pointer"
          onClick={onDisbandClick}
        >
          <div className="flex items-center gap-2.5 text-xs font-medium">
              <Trash2 className="size-4" />
              <span>Giải tán nhóm</span>
            </div>
        </Button>
        : (
        <LeaveGroupConfirmDialog onConfirm={onLeaveConfirm}>
          <Button
            type="button"
            variant="destructive"
            className="flex items-center justify-between w-full p-3 rounded-[5px] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium">
              <LogOut className="size-4" />
              <span>Rời nhóm</span>
            </div>
          </Button>
        </LeaveGroupConfirmDialog>
      ))}
    </div>
  );
}
