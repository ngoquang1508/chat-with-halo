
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

interface Props {
  onClose: () => void;
}

const NewMessageDialog = ({ onClose }: Props) => {
  const { friends, getFriends } = useFriendStore();

  const {
    conversations,
    createConversation,
    fetchMessages,
    setActiveConversation,
    loading,
  } = useChatStore();

  const [search, setSearch] = useState("");
  const [isGroupMode, setIsGroupMode] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<Friend[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (friends.length === 0) {
      getFriends();
    }
  }, [friends.length, getFriends]);

  // Tìm kiếm bạn bè
  const filteredFriends = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return friends.filter((friend) => {
      if (!keyword) return true;

      return (
        friend.displayName.toLowerCase().includes(keyword) ||
        friend.username.toLowerCase().includes(keyword)
      );
    });
  }, [friends, search]);

  // Tìm kiếm nhóm
  const filteredGroups = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return conversations.filter((convo) => {
      if (convo.type !== "group") return false;
      if (!keyword) return true;

      return convo.group?.name?.toLowerCase().includes(keyword);
    });
  }, [conversations, search]);

  // Chuyển chế độ tạo nhóm
  const handleToggleGroupMode = () => {
    setIsGroupMode(true);
    setSearch("");
    setGroupName("");
    setSelectedUsers([]);
  };

  // Hủy tạo nhóm
  const handleCancelGroup = () => {
    setIsGroupMode(false);
    setSearch("");
    setGroupName("");
    setSelectedUsers([]);
  };

  // Chọn / bỏ chọn bạn bè
  const handleToggleFriend = (friend: Friend) => {
    setSelectedUsers((prev) => {
      const isSelected = prev.some((user) => user._id === friend._id);

      if (isSelected) {
        return prev.filter((user) => user._id !== friend._id);
      }

      return [...prev, friend];
    });
  };

  // Mở cuộc trò chuyện riêng
  const handleOpenConversation = async (friendId: string) => {
    if (isCreating) return;

    try {
      setIsCreating(true);

      await createConversation("direct", "", [friendId]);

      const conversationId =
        useChatStore.getState().activeConversationId;

      if (!conversationId) {
        throw new Error("Không tìm thấy cuộc trò chuyện");
      }

      await fetchMessages(conversationId);
      onClose();
    } catch (error) {
      console.error("Lỗi khi mở cuộc trò chuyện:", error);
      toast.error("Không thể mở cuộc trò chuyện. Vui lòng thử lại!");
    } finally {
      setIsCreating(false);
    }
  };

  // Mở nhóm có sẵn
  const handleOpenGroup = async (conversationId: string) => {
    if (isCreating) return;

    try {
      setIsCreating(true);

      setActiveConversation(conversationId);
      await fetchMessages(conversationId);

      onClose();
    } catch (error) {
      console.error("Lỗi khi mở nhóm:", error);
      toast.error("Không thể mở nhóm chat. Vui lòng thử lại!");
    } finally {
      setIsCreating(false);
    }
  };

  // Tạo nhóm
  const handleCreateGroup = async () => {
    if (isCreating || loading) return;

    if (!groupName.trim()) {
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
        groupName.trim(),
        selectedUsers.map((user) => user._id),
      );

      setSearch("");
      setGroupName("");
      setSelectedUsers([]);
      setIsGroupMode(false);
      onClose();
    } catch (error) {
      console.error("Lỗi khi tạo nhóm:", error);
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

        {/* Action tạo nhóm */}
        {!isGroupMode ? (
          <button
            type="button"
            onClick={handleToggleGroupMode}
            className="w-full bg-white/5 py-2 px-4 rounded-sm flex justify-between shrink-0 items-center gap-2 text-sm font-medium text-primary hover:opacity-80 transition-opacity cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <Users className="size-4" />
              Tạo nhóm chat
            </span>

            <ChevronRight className="size-4" />
          </button>
        ) : (
          <>
            {/* Row tạo nhóm */}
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
                disabled={
                  isCreating ||
                  loading ||
                  !groupName.trim() ||
                  selectedUsers.length === 0
                }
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
                onClick={handleCancelGroup}
                disabled={isCreating}
                className="size-9 shrink-0"
                aria-label="Hủy tạo nhóm"
              >
                Hủy
              </Button>
            </div>

            {/* Danh sách thành viên đã chọn */}
            <div className="flex min-w-0 min-h-8 shrink-0 items-center gap-2">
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
                className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overflow-y-hidden pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Danh sách gợi ý / kết quả */}
        <div className="flex min-h-0 flex-1 flex-col space-y-1 overflow-hidden">
          <p className="shrink-0 text-sm font-semibold text-muted-foreground">
            {search.trim() ? "Kết quả tìm kiếm" : "Gợi ý"}
          </p>

          <div className="min-h-0 mt-2 flex-1 overflow-y-auto overflow-x-hidden beautiful-scrollbar">
            {/* Friends */}
            {filteredFriends.map((friend) => {
              const isSelected = selectedUsers.some(
                (user) => user._id === friend._id,
              );

              return (
                <button
                  key={friend._id}
                  type="button"
                  disabled={isCreating}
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

            {/* Groups - chỉ hiển thị ngoài chế độ tạo nhóm */}
            {!isGroupMode &&
              filteredGroups.map((convo) => (
                <button
                  key={convo._id}
                  type="button"
                  disabled={isCreating}
                  onClick={() => handleOpenGroup(convo._id)}
                  className="flex w-full items-center gap-3 rounded-sm p-2 text-left transition-colors hover:bg-muted disabled:opacity-50"
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Users className="size-5 text-primary" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {convo.group?.name || "Nhóm chưa có tên"}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Nhóm chat
                    </p>
                  </div>
                </button>
              ))}

            {/* Empty state */}
            {filteredFriends.length === 0 &&
              (isGroupMode || filteredGroups.length === 0) && (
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
