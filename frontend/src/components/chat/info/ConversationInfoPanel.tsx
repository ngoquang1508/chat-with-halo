import React, { useState } from "react";
import type { Conversation, Participant } from "@/types/chat";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import { useSocketStore } from "@/stores/useSocketStore";
import {
  X,
  Bell,
  BellOff,
  Pin,
  Ban,
  BadgeCheck,
  Palette,
  ChevronRight,
  Users,
  LogOut,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import MuteDialog from "@/components/dialogs/MuteDialog";
import { isMuted } from "@/lib/notification";
import UserAvatar from "@/components/common/UserAvatar";
import { Button } from "@/components/ui/button";
import { LeaveGroupConfirmDialog } from "@/components/dialogs/LeaveGroupConfirmDialog";
import { chatService } from "@/services/chatService";
import { useFriendStore } from "@/stores/useFriendStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface ConversationInfoPanelProps {
  conversation: Conversation;
  onClose: () => void;
}

export const ConversationInfoPanel: React.FC<ConversationInfoPanelProps> = ({
  conversation,
  onClose,
}) => {
  const { user } = useAuthStore();
  const { pinnedMessages, muteConversation, leaveConversation, hideConversation } = useChatStore();
  const { onlineUsers } = useSocketStore();
  const [openMuteDialog, setOpenMuteDialog] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [kickTarget, setKickTarget] = useState<Participant | null>(null);
  const [disbandOpen, setDisbandOpen] = useState(false);
  const [name, setName] = useState(conversation.group?.name ?? "");
  const { friends, getFriends } = useFriendStore();
  const isOwner = conversation.group?.createdBy === user?._id;
  const availableFriends = friends.filter((friend) => !conversation.participants.some((p) => p._id === friend._id));

  const runGroupAction = async (action: () => Promise<void>, success: string, refresh = true) => {
    setBusy(true);
    try {
      await action();
      if (refresh) {
        await useChatStore.getState().fetchConversationById(conversation._id).catch(() => {
          toast.error("Không thể cập nhật thông tin nhóm. Vui lòng tải lại.");
        });
      }
      toast.success(success);
      return true;
    } catch (error) {
      console.error("Lỗi thao tác nhóm:", error);
      toast.error("Có lỗi xảy ra. Vui lòng thử lại.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!user) return null;

  const isGroup = conversation.type === "group";
  const otherUser = isGroup
    ? null
    : conversation.participants.find((p) => p._id !== user._id);

  const title = isGroup
    ? conversation.group?.name || "Nhóm trò chuyện"
    : otherUser?.displayName || "Người dùng";

  const isOnline = otherUser ? onlineUsers.includes(otherUser._id) : false;
  const isConvoMuted = isMuted(conversation);

  return (
    <aside className="flex flex-col h-full w-full md:w-[320px] lg:w-[340px] bg-white dark:bg-slate-900 border-l border-slate-200/70 dark:border-slate-800 flex-shrink-0 select-none overflow-hidden animate-in slide-in-from-right duration-200">
      {/* Header: Tiêu đề & Nút đóng */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
          Thông tin hội thoại
        </h3>
        <button
          type="button"
          onClick={onClose}
          title="Đóng thông tin"
          className="size-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="size-4.5" />
        </button>
      </div>

      {/* Nội dung cuộn mượt */}
      <div className="flex-1 overflow-y-auto beautiful-scrollbar p-5 space-y-6">
        {/* Profile card */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-3 group">
            <div className="p-1 rounded-3xl bg-gradient-to-tr from-indigo-100 to-purple-100 dark:from-slate-800 dark:to-slate-700 shadow-sm">
              <Avatar className="size-24 rounded-sm border-2 border-white dark:border-slate-800">
                <AvatarImage
                  src={
                    isGroup ? undefined : (otherUser?.avatarUrl ?? undefined)
                  }
                  className="object-cover"
                />
                <AvatarFallback className="bg-indigo-100 text-indigo-700 font-bold text-xl rounded-sm">
                  {title.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>
            {/* Dot online */}
            {isOnline && (
              <span className="absolute bottom-1 right-1 size-4 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
            )}
          </div>

          {/* Tên & Huy hiệu xác minh */}
          <div className="flex items-center gap-1.5 justify-center mb-1">
            <h4 className="font-bold text-base text-slate-900 dark:text-white">
              {title}
            </h4>
            {!isGroup && (
              <BadgeCheck className="size-4 text-[#5865F2] fill-[#5865F2]/20" />
            )}
          </div>
          {isGroup && isOwner && (editingName ? (
            <form className="flex gap-2 mt-2" onSubmit={async (event) => {
              event.preventDefault();
              const trimmed = name.trim();
              if (!trimmed) return;
              if (await runGroupAction(() => chatService.renameGroup(conversation._id, trimmed), "Đã đổi tên nhóm")) setEditingName(false);
            }}>
              <input aria-label="Tên nhóm" className="border rounded px-2 min-w-0 w-36" value={name} onChange={(event) => setName(event.target.value)} maxLength={100} />
              <Button type="submit" size="sm" disabled={busy || !name.trim()}>Lưu</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setEditingName(false)}>Hủy</Button>
            </form>
          ) : <Button type="button" variant="outline" size="sm" onClick={() => { setName(title); setEditingName(true); }}>Đổi tên nhóm</Button>)}
        </div>

        {/* Cụm 3 nút hành động: Thông báo, Ghim tin, Và ẩn nhóm */}
        <div className="grid grid-cols-3 gap-2.5">
          {/* Nút Thông báo */}
          <button
            type="button"
            onClick={() => {
              if (isConvoMuted) {
                muteConversation(conversation._id, null);
              } else {
                setOpenMuteDialog(true);
              }
            }}
            className={`flex flex-col items-center justify-center p-3 rounded-sm transition-all duration-200 ${
              isConvoMuted
                ? "bg-slate-100 dark:bg-slate-800 text-slate-400"
                : "bg-indigo-50/60 dark:bg-indigo-950/30 text-[#5865F2] hover:bg-indigo-100/70"
            }`}
          >
            {isConvoMuted ? (
              <BellOff className="size-5 mb-1.5" />
            ) : (
              <Bell className="size-5 mb-1.5" />
            )}
            <span className="text-[11px] font-medium">Thông báo</span>
          </button>

          {/* Nút Ghim tin */}
          <button
            type="button"
            onClick={() =>
              toast.info(
                pinnedMessages.length > 0
                  ? `Cuộc trò chuyện có ${pinnedMessages.length} tin nhắn được ghim`
                  : "Chưa có tin nhắn nào được ghim trong cuộc trò chuyện",
              )
            }
            className="flex flex-col items-center justify-center p-3 rounded-sm bg-indigo-50/60 dark:bg-indigo-950/30 text-[#5865F2] hover:bg-indigo-100/70 transition-all duration-200"
          >
            <Pin className="size-5 mb-1.5 rotate-45" />
            <span className="text-[11px] font-medium">Ghim tin</span>
          </button>

          {/* Nút ẩn convo */}
          <button
            type="button"
            onClick={() => {
              hideConversation(conversation._id);
              onClose();
            }}
            className="flex flex-col items-center justify-center p-3 rounded-sm bg-rose-50/60 dark:bg-rose-950/30 text-rose-500 hover:bg-rose-100/70 transition-all duration-200"
          >
            <Ban className="size-5 mb-1.5" />
            <span className="text-[11px] font-medium">Ẩn</span>
          </button>
        </div>

        {/* Danh sách thành viên (Nếu là nhóm) */}
        {isGroup && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span className="flex items-center gap-1.5">
                <Users className="size-4 text-[#5865F2]" />
                <span>
                  Thành viên nhóm ({conversation.participants.length})
                </span>
              </span>
              <Button size="sm" variant="outline" onClick={() => { setSelected([]); setAddOpen(true); void getFriends(); }}>Thêm</Button>
            </div>

            <div className="space-y-1.5 max-h-52 overflow-y-auto beautiful-scrollbar">
              {conversation.participants.map((p: Participant) => {
                const isGroupCreator = p._id === conversation.group?.createdBy;
                return (
                  <div
                    key={p._id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50"
                  >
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

                    <span
                      className={`text-xs font-semibold shrink-0`}
                    >
                      {isGroupCreator ? "Trưởng nhóm" : "Thành viên"}
                    </span>
                    {isOwner && !isGroupCreator && <Button size="sm" variant="ghost" disabled={busy} onClick={() => setKickTarget(p)}>Xóa</Button>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Danh sách Menu cài đặt cuộc trò chuyện */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          {/* Đổi chủ đề đoạn chat */}
          <button
            type="button"
            onClick={() => toast.info("Tính năng đổi chủ đề đoạn chat sắp ra mắt")}
            className="flex items-center justify-between w-full p-3 rounded-[5px] hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200">
              <Palette className="size-4 text-slate-400" />
              <span>Đổi chủ đề đoạn chat</span>
            </div>
            <ChevronRight className="size-4 text-slate-400" />
          </button>

          {/* Nút rời nhóm */}
          {isGroup && isOwner && <Button type="button" variant="destructive" disabled={busy} className="w-full" onClick={() => setDisbandOpen(true)}>Giải tán nhóm</Button>}
          {isGroup && !isOwner && (
            <LeaveGroupConfirmDialog
              onConfirm={async () => {
                if (await runGroupAction(() => leaveConversation(conversation._id), "Đã rời nhóm", false)) onClose();
              }}
            >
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
          )}
        </div>
      </div>

      <AlertDialog open={kickTarget !== null} onOpenChange={(open) => { if (!open && !busy) setKickTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa {kickTarget?.displayName} khỏi nhóm?</AlertDialogTitle>
            <AlertDialogDescription>Thành viên này sẽ không còn quyền truy cập nhóm. Lịch sử tin nhắn vẫn được giữ lại cho các thành viên còn lại.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Hủy</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={async (event) => {
              event.preventDefault();
              if (kickTarget && await runGroupAction(() => chatService.removeGroupMember(conversation._id, kickTarget._id), "Đã xóa thành viên")) setKickTarget(null);
            }}>Xóa thành viên</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={disbandOpen} onOpenChange={(open) => { if (!busy) setDisbandOpen(open); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Giải tán nhóm?</AlertDialogTitle>
            <AlertDialogDescription>Nhóm và toàn bộ tin nhắn sẽ bị xóa vĩnh viễn đối với tất cả thành viên. Hành động này không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Hủy</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={async (event) => {
              event.preventDefault();
              if (await runGroupAction(() => chatService.disbandGroup(conversation._id), "Đã giải tán nhóm", false)) {
                setDisbandOpen(false);
                useChatStore.getState().removeGroupAccess(conversation._id);
                onClose();
              }
            }}>Giải tán nhóm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Thêm bạn bè vào nhóm</DialogTitle></DialogHeader>
          <div className="max-h-64 overflow-y-auto space-y-2">
            {availableFriends.length === 0 && <p>Không có bạn bè để thêm.</p>}
            {availableFriends.map((friend) => <label key={friend._id} className="flex items-center gap-2">
              <input type="checkbox" checked={selected.includes(friend._id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, friend._id] : current.filter((id) => id !== friend._id))} />
              {friend.displayName}
            </label>)}
          </div>
          <Button disabled={busy || selected.length === 0} onClick={async () => {
            if (await runGroupAction(() => chatService.addGroupMembers(conversation._id, selected), "Đã thêm thành viên")) setAddOpen(false);
          }}>Thêm thành viên</Button>
        </DialogContent>
      </Dialog>
      {/* Mute dialog */}
      {openMuteDialog && (
        <MuteDialog
          open={openMuteDialog}
          onOpenChange={setOpenMuteDialog}
          onConfirm={(mutedUntil) => {
            muteConversation(conversation._id, mutedUntil);
            setOpenMuteDialog(false);
          }}
        />
      )}
    </aside>
  );
};
