import { useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import type { Conversation } from "@/types/chat";
import MuteDialog from "@/components/dialogs/MuteDialog";
import { useConversationInfo } from "@/hooks/useConversationInfo";
import { ConversationProfile } from "./ConversationProfile";
import { ConversationActions } from "./ConversationActions";
import { GroupMembers } from "./GroupMembers";
import { AddGroupMembersDialog } from "../../dialogs/AddGroupMembersDialog";
import { RemoveGroupMemberConfirmDialog } from "@/components/dialogs/RemoveGroupMemberConfirmDialog";
import { DisbandGroupConfirmDialog } from "@/components/dialogs/DisbandGroupConfirmDialog";
import { HideConvoConfirmDialog } from "@/components/dialogs/HideConvoConfirmDialog";

interface ConversationInfoPanelProps {
  conversation: Conversation;
  onClose: () => void;
}

export const ConversationInfoPanel = ({ conversation, onClose }: ConversationInfoPanelProps) => {
  const info = useConversationInfo(conversation, onClose);
  const [hideConvoOpen, setHideConvoOpen] = useState(false);
  if (!info.user) return null;

  return (
    <aside className="flex flex-col h-full w-full md:w-[320px] lg:w-[340px] bg-white dark:bg-slate-900 border-l border-slate-200/70 dark:border-slate-800 flex-shrink-0 select-none overflow-hidden animate-in slide-in-from-right duration-200">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
        <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Thông tin hội thoại</h3>
        <button
          type="button"
          onClick={onClose}
          title="Đóng thông tin"
          className="size-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="size-4.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto beautiful-scrollbar p-5 space-y-6">
        <ConversationProfile
          conversation={conversation}
          userId={info.user._id}
          onlineUsers={info.onlineUsers}
          busy={info.busy}
          runGroupAction={info.runGroupAction}
        />
        {info.isGroup && (
          <GroupMembers
            participants={conversation.participants}
            createdBy={conversation.group?.createdBy}
            onAdd={info.openAddMembers}
            isOwner={info.isOwner}
            busy={info.busy}
            onRemove={info.setKickTarget}
          />
        )}
        <ConversationActions
          isConvoMuted={info.isConvoMuted}
          onMuteClick={info.toggleMute}
          onPinClick={info.showPinnedMessages}
          onHideClick={() => setHideConvoOpen(true)}
          isGroup={info.isGroup}
          isOwner={info.isOwner}
          busy={info.busy}
          onThemeClick={() => toast.info("Tính năng đổi chủ đề đoạn chat sắp ra mắt")}
          onDisbandClick={() => info.setDisbandOpen(true)}
          onLeaveConfirm={info.leave}
        />
      </div>

      <HideConvoConfirmDialog
        open={hideConvoOpen}
        isGroup={info.isGroup}
        onOpenChange={setHideConvoOpen}
        onConfirm={info.hide}
      />
      <RemoveGroupMemberConfirmDialog
        target={info.kickTarget}
        busy={info.busy}
        onTargetChange={info.setKickTarget}
        onConfirm={info.kick}
      />
      <DisbandGroupConfirmDialog
        open={info.disbandOpen}
        busy={info.busy}
        onOpenChange={info.setDisbandOpen}
        onConfirm={info.disband}
      />
      <AddGroupMembersDialog
        open={info.addOpen}
        onOpenChange={info.setAddOpen}
        availableFriends={info.availableFriends}
        selected={info.selected}
        setSelected={info.setSelected}
        busy={info.busy}
        onAdd={info.addMembers}
      />
      {info.openMuteDialog && (
        <MuteDialog
          open={info.openMuteDialog}
          onOpenChange={info.setOpenMuteDialog}
          onConfirm={info.confirmMute}
        />
      )}
    </aside>
  );
};
