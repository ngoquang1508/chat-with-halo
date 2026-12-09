import { useState } from "react";
import { toast } from "sonner";
import type { Conversation, Participant } from "@/types/chat";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import { useFriendStore } from "@/stores/useFriendStore";
import { useSocketStore } from "@/stores/useSocketStore";
import { isMuted } from "@/lib/notification";
import { chatService } from "@/services/chatService";

export function useConversationInfo(conversation: Conversation, onClose: () => void) {
  const { user } = useAuthStore();
  const { pinnedMessages, muteConversation, leaveConversation, hideConversation } = useChatStore();
  const { onlineUsers } = useSocketStore();
  const { friends, getFriends } = useFriendStore();
  const [openMuteDialog, setOpenMuteDialog] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [kickTarget, setKickTarget] = useState<Participant | null>(null);
  const [disbandOpen, setDisbandOpen] = useState(false);

  const isGroup = conversation.type === "group";
  const isOwner = conversation.group?.createdBy === user?._id;
  const availableFriends = friends.filter(friend => !conversation.participants.some(participant => participant._id === friend._id));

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

  const showPinnedMessages = () => toast.info(
    pinnedMessages.length > 0
      ? `Cuộc trò chuyện có ${pinnedMessages.length} tin nhắn được ghim`
      : "Chưa có tin nhắn nào được ghim trong cuộc trò chuyện",
  );
  const toggleMute = () => {
    if (isMuted(conversation)) muteConversation(conversation._id, null);
    else setOpenMuteDialog(true);
  };
  const confirmMute = (mutedUntil: Date | null) => {
    muteConversation(conversation._id, mutedUntil);
    setOpenMuteDialog(false);
  };
  const hide = () => {
    hideConversation(conversation._id);
    onClose();
  };
  const openAddMembers = () => {
    setSelected([]);
    setAddOpen(true);
    void getFriends();
  };
  const addMembers = async () => {
    if (await runGroupAction(() => chatService.addGroupMembers(conversation._id, selected), "Đã thêm thành viên")) setAddOpen(false);
  };
  const leave = async () => {
    if (await runGroupAction(() => leaveConversation(conversation._id), "Đã rời nhóm", false)) onClose();
  };
  const kick = async () => {
    if (kickTarget && await runGroupAction(() => chatService.removeGroupMember(conversation._id, kickTarget._id), "Đã xóa thành viên")) setKickTarget(null);
  };
  const disband = async () => {
    if (await runGroupAction(() => chatService.disbandGroup(conversation._id), "Đã giải tán nhóm", false)) {
      setDisbandOpen(false);
      useChatStore.getState().removeGroupAccess(conversation._id);
      onClose();
    }
  };

  return {
    user, onlineUsers, isGroup, isOwner, isConvoMuted: isMuted(conversation), busy, runGroupAction,
    openMuteDialog, setOpenMuteDialog, confirmMute, toggleMute, showPinnedMessages, hide,
    addOpen, setAddOpen, selected, setSelected, availableFriends, openAddMembers, addMembers,
    kickTarget, setKickTarget, kick, disbandOpen, setDisbandOpen, disband, leave,
  };
}
