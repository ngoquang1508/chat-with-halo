
import { useEffect, useMemo, useState } from "react";
import {
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import UserAvatar from "@/components/common/UserAvatar";
import { useFriendStore } from "@/stores/useFriendStore";
import { useChatStore } from "@/stores/useChatStore";
import type { Friend } from "@/types/user";
import type { Conversation } from "@/types/chat";
import { chatService } from "@/services/chatService";
import {
  Search,
  Users,
  Check,
  Circle,
  X,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import GroupChatAvatar from "../common/GroupChatAvatar";

interface Props {
  onClose: () => void;
}

const NewMessageDialog = ({ onClose }: Props) => {
  const { friends, getFriends } = useFriendStore();

  const {
    conversations,
    createConversation,
    fetchConversationById,
    fetchMessages,
    setActiveConversation,
    loading,
  } = useChatStore();

  // States
  const [search, setSearch] = useState("");
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<Friend[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [groups, setGroups] = useState<Conversation[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [groupsError, setGroupsError] = useState(false);

  const isBusy = isCreating || loading;
  const keyword = search.trim().toLowerCase();

  // Fetch friends
  useEffect(() => {
    if (friends.length === 0) {
      getFriends();
    }
  }, [friends.length, getFriends]);

  useEffect(() => {
    let cancelled = false;
    chatService.fetchGroups()
      .then(({ conversations: result }) => {
        if (!cancelled) setGroups(result);
      })
      .catch(() => {
        if (!cancelled) setGroupsError(true);
      })
      .finally(() => {
        if (!cancelled) setGroupsLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Filter friends
  const filteredFriends = useMemo(() => {
    if (!keyword) return friends;

    return friends.filter(
      ({ displayName, username }) =>
        displayName.toLowerCase().includes(keyword) ||
        username.toLowerCase().includes(keyword),
    );
  }, [friends, keyword]);

  // Filter groups
  const filteredGroups = useMemo(() => {
    const allGroups = new Map(groups.map((group) => [group._id, group]));
    conversations.filter((conversation) => conversation.type === "group")
      .forEach((group) => allGroups.set(group._id, group));
    return Array.from(allGroups.values()).filter((conversation) => {
      if (conversation.type !== "group") return false;

      return (
        !keyword ||
        conversation.group?.name?.toLowerCase().includes(keyword)
      );
    });
  }, [conversations, groups, keyword]);

  // Reset group form
  const resetGroupForm = () => {
    setIsGroupMode(false);
    setGroupName("");
    setSelectedUsers([]);
    setSearch("");
  };

  // Toggle group mode
  const handleToggleGroupMode = () => {
    setIsGroupMode(true);
    setSearch("");
    setGroupName("");
    setSelectedUsers([]);
  };

  // Toggle selected friend
  const handleToggleFriend = (friend: Friend) => {
    setSelectedUsers((prev) =>
      prev.some((user) => user._id === friend._id)
        ? prev.filter((user) => user._id !== friend._id)
        : [...prev, friend],
    );
  };

  // Open direct conversation
  const handleOpenConversation = async (friendId: string) => {
    if (isCreating || loading) return;

    try {
      setIsCreating(true);

      const conversation = await createConversation(
        "direct",
        "",
        [friendId],
      );

      await fetchMessages(conversation._id);

      onClose();
    } catch (error) {
      console.error("Lỗi khi mở cuộc trò chuyện:", error);
      toast.error("Không thể mở cuộc trò chuyện. Vui lòng thử lại!");
    } finally {
      setIsCreating(false);
    }
  };

  // Open existing group
  const handleOpenGroup = async (conversationId: string) => {
    if (isBusy) return;

    try {
      setIsCreating(true);

      await chatService.reopenGroup(conversationId);
      await fetchConversationById(conversationId);
      setActiveConversation(conversationId);
      await fetchMessages(conversationId);

      onClose();
    } catch (error) {
      toast.error("Không thể mở nhóm chat. Vui lòng thử lại!");
    } finally {
      setIsCreating(false);
    }
  };

  // Create group
  const handleCreateGroup = async () => {
    if (isBusy) return;

    const trimmedName = groupName.trim();

    if (!trimmedName) {
      toast.warning("Vui lòng nhập tên nhóm");
      return;
    }

    if (selectedUsers.length === 0) {
      toast.warning("Bạn phải chọn ít nhất 1 thành viên");
      return;
    }

    try {
      setIsCreating(true);

      await createConversation(
        "group",
        trimmedName,
        selectedUsers.map(({ _id }) => _id),
      );

      resetGroupForm();
      onClose();
    } catch (error) {
      toast.error("Không thể tạo nhóm. Vui lòng thử lại!");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <DialogContent
      aria-describedby={undefined}
      className="sm:max-w-106.25 max-h-[55vh] overflow-hidden border-none flex flex-col"
    >
      <DialogHeader className="shrink-0">
        <DialogTitle className="text-center">
          Tin nhắn mới
        </DialogTitle>
      </DialogHeader>

      <div className="flex min-h-0 flex-col gap-3 overflow-hidden">
        {/* Search */}
        <div className="relative shrink-0">
          {isGroupMode ? (
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          ) : (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              Đến:
            </span>
          )}

          <Input
            placeholder={
              isGroupMode
                ? "Tìm bạn bè để thêm vào nhóm"
                : "Hãy nhập tên hoặc nhóm"
            }
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-border"
          />
        </div>

        {/* Create group action */}
        {!isGroupMode ? (
          <button
            type="button"
            onClick={handleToggleGroupMode}
            className="flex w-full shrink-0 items-center justify-between gap-2 rounded-sm bg-white/5 px-4 py-2 text-sm font-medium text-primary transition-opacity hover:opacity-80"
          >
            <span className="flex items-center gap-3">
              <Users className="size-4" />
              Tạo nhóm chat
            </span>

            <ChevronRight className="size-4" />
          </button>
        ) : (
          <>
            {/* Group name and actions */}
            <div className="flex shrink-0 items-center gap-2">
              <Input
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Tên nhóm..."
                className="h-9 min-w-0 flex-1 focus-visible:ring-0 focus-visible:ring-offset-0 focus:border-border"
                autoFocus
              />

              <Button
                type="button"
                size="sm"
                disabled={isBusy || !groupName.trim() || selectedUsers.length === 0}
                onClick={handleCreateGroup}
                className="h-9 shrink-0 text-white hover:opacity-90"
              >
                {isCreating ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  "Tạo"
                )}
              </Button>

              <Button
                type="button"
                variant="link"
                size="icon"
                onClick={resetGroupForm}
                disabled={isBusy}
                className="size-9 shrink-0"
                aria-label="Hủy tạo nhóm"
              >
                Hủy
              </Button>
            </div>

            {/* Selected members */}
            <div className="flex min-h-8 min-w-0 shrink-0 items-center gap-2">
              <span className="shrink-0 text-xs text-muted-foreground">
                Thành viên:
              </span>

              <div
                onWheel={(e) => {
                  const container = e.currentTarget;

                  if (container.scrollWidth > container.clientWidth) {
                    container.scrollLeft += e.deltaY;
                  }
                }}
                className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {selectedUsers.map((user) => (
                  <div
                    key={user._id}
                    className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted px-2 py-1"
                  >
                    <UserAvatar
                      type="chat"
                      name={user.displayName}
                      avatarUrl={user.avatarUrl}
                      className="!size-4"
                    />

                    <span className="max-w-20 truncate text-xs font-medium">
                      {user.displayName}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleToggleFriend(user)}
                      className="rounded-full p-0.5 hover:bg-background"
                      aria-label={`Xóa ${user.displayName} khỏi nhóm`}
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Suggestions and search results */}
        <div className="flex min-h-0 flex-1 flex-col space-y-1 overflow-hidden">
          <p className="shrink-0 text-sm font-semibold text-muted-foreground">
            {keyword ? "Kết quả tìm kiếm" : "Gợi ý"}
          </p>

          <div className="beautiful-scrollbar mt-2 min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
            {/* Friends */}
            {filteredFriends.map((friend) => {
              const isSelected = selectedUsers.some(
                ({ _id }) => _id === friend._id,
              );

              return (
                <button
                  key={friend._id}
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    isGroupMode
                      ? handleToggleFriend(friend)
                      : handleOpenConversation(friend._id)
                  }
                  className="flex w-full items-center gap-3 rounded-sm p-2 text-left transition-colors duration-150 hover:bg-muted disabled:opacity-50"
                >
                  <UserAvatar
                    type="chat"
                    name={friend.displayName}
                    avatarUrl={friend.avatarUrl}
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {friend.displayName}
                    </p>

                    <p className="truncate text-xs text-muted-foreground">
                      @{friend.username}
                    </p>
                  </div>

                  {isGroupMode && (
                    <div className="flex size-5 shrink-0 items-center justify-center">
                      {isSelected ? (
                        <div className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3.5" />
                        </div>
                      ) : (
                        <Circle className="size-5 text-muted-foreground" />
                      )}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Existing groups */}
            {!isGroupMode &&
              filteredGroups.map((conversation) => (
                <button
                  key={conversation._id}
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleOpenGroup(conversation._id)}
                  className="flex w-full items-center gap-3 rounded-sm p-2 text-left transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <GroupChatAvatar 
                      type="sidebar"
                      participants={conversation.participants} 
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {conversation.group?.name || "Nhóm chưa có tên"}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Nhóm chat
                    </p>
                  </div>
                </button>
              ))}

            {!isGroupMode && groupsLoading && (
              <p className="py-2 text-center text-xs text-muted-foreground">Đang tải danh sách nhóm...</p>
            )}
            {!isGroupMode && groupsError && (
              <p className="py-2 text-center text-xs text-destructive">Không thể tải đầy đủ danh sách nhóm. Vui lòng mở lại hộp thoại để thử lại.</p>
            )}

            {/* Empty state */}
            {filteredFriends.length === 0 &&
              (isGroupMode || (!groupsLoading && !groupsError && filteredGroups.length === 0)) && (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  Không tìm thấy kết quả phù hợp
                </div>
              )}
          </div>
        </div>
      </div>
    </DialogContent>
  );
};

export default NewMessageDialog;
