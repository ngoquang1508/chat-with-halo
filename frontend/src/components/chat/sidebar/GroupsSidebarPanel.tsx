import React, { useCallback, useMemo, useState } from "react";
import { UsersRound } from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import { SearchSidebar } from "@/components/chat/sidebar/SearchSidebar";
import { ConversationList } from "@/components/chat/sidebar/ConversationList";

interface GroupsSidebarPanelProps {
  onOpenNewGroup: () => void;
}

/**
 * Panel danh sách nhóm chat hiển thị ở cột Sidebar khi chọn tab "groups"
 */
export const GroupsSidebarPanel: React.FC<GroupsSidebarPanelProps> = ({
  onOpenNewGroup,
}) => {
  const {
    conversations,
    convoLoading,
    activeConversationId,
    setActiveConversation,
    fetchMessages,
    messages,
  } = useChatStore();

  const [searchQuery, setSearchQuery] = useState("");
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const handleSelectConversation = useCallback(
    async (id: string) => {
      setActiveConversation(id);
      if (!messages[id]) {
        await fetchMessages(id);
      }
    },
    [messages, setActiveConversation, fetchMessages],
  );

  const groupConversations = useMemo(() => {
    return conversations.filter((convo) => {
      if (convo.type !== "group") return false;
      if (!normalizedQuery) return true;
      return (convo.group?.name ?? "").toLowerCase().includes(normalizedQuery);
    });
  }, [conversations, normalizedQuery]);

  return (
    <div className="relative flex h-full w-full flex-shrink-0 select-none flex-col overflow-hidden border-r border-slate-200/70 bg-[#f8f9fd] dark:border-slate-800 dark:bg-slate-900/90 md:w-[340px] lg:w-[360px]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Nhóm
        </h2>
        <button
          type="button"
          onClick={onOpenNewGroup}
          title="Tạo nhóm mới"
          aria-label="Tạo nhóm mới"
          className="size-9 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <UsersRound className="size-5" />
        </button>
      </div>

      {/* Tìm kiếm nhóm */}
      <SearchSidebar searchQuery={searchQuery} onChange={setSearchQuery} />

      {/* Danh sách nhóm */}
      <ConversationList
        conversations={groupConversations}
        activeConversationId={activeConversationId}
        loading={convoLoading}
        onSelectConversation={handleSelectConversation}
      />
    </div>
  );
};
