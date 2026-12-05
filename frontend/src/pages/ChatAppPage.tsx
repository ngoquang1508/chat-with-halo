import { useState, useEffect } from "react";
import { useChatStore } from "@/stores/useChatStore";
import { useFriendStore } from "@/stores/useFriendStore";
import { AppSideNav } from "@/components/navigation/AppSideNav";
import { AppBottomNav } from "@/components/navigation/AppBottomNav";
import { ChatSidebar } from "@/components/chat/sidebar/ChatSidebar";
import { PeopleView } from "@/components/friends/PeopleView/PeopleView";
import { ProfileSidebarPanel } from "@/components/profile/ProfileSidebarPanel";
import { ChatWindow } from "@/components/chat/window/ChatWindow";
import { ConversationInfoPanel } from "@/components/chat/info/ConversationInfoPanel";
import ChatWelcomeScreen from "@/components/chat/window/ChatWelcomeScreen";
import AddFriendModal from "@/components/friends/AddFriendModal/AddFriendModal";
import FriendRequestDialog from "@/components/friends/FriendRequestDialog/FriendRequestDialog";
import NewMessageDialog from "@/components/dialogs/NewMessageDialog";
import ProfileDialog from "@/components/profile/ProfileDialog";
import { Dialog } from "@/components/ui/dialog";
import type { NavMobileTab, ProfileSection } from "@/types/navigation";

/**
 * Trang chính Chat App
 * Hỗ trợ Responsive 4 cột trên Desktop và chuyển màn hình linh hoạt trên Mobile
 */
const ChatAppPage = () => {
  const {
    activeConversationId,
    conversations,
    markAsSeen,
    fetchConversations,
    fetchPinnedMessages,
  } = useChatStore();

  const { getFriends, getAllFriendRequests } = useFriendStore();

  // Quản lý tab đang chọn trên thanh điều hướng
  const [activeTab, setActiveTab] = useState<NavMobileTab>("conversations");

  // Quản lý mục con đang chọn cho tab Hồ sơ (Master-Detail)
  const [profileSection, setProfileSection] = useState<ProfileSection | null>(
    () =>
      typeof window !== "undefined" && window.innerWidth >= 768
        ? "appearance"
        : null,
  );

  // Quản lý mở các modal
  const [openAddFriendModal, setOpenAddFriendModal] = useState(false);
  const [openFriendRequestDialog, setOpenFriendRequestDialog] = useState(false);
  const [openNewMessageModal, setOpenNewMessageModal] = useState(false);
  const [openProfileModal, setOpenProfileModal] = useState(false);

  // Quản lý trạng thái mở/đóng Cột thông tin bên phải (Right Info Panel)
  // Mặc định mở trên màn hình lớn (Desktop >= 1280px)
  const [isInfoOpen, setIsInfoOpen] = useState(false);

  // Tải danh sách hội thoại, bạn bè và lời mời kết bạn khi khởi động
  useEffect(() => {
    fetchConversations();
    getFriends();
    getAllFriendRequests();
  }, []);

  const selectedConvo =
    conversations.find((c) => c._id === activeConversationId) ?? null;

  // Tự động tải tin nhắn ghim khi đổi cuộc trò chuyện
  useEffect(() => {
    if (!selectedConvo) return;
    fetchPinnedMessages(selectedConvo._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConvo?._id]);

  // Đánh dấu đã đọc khi mở cuộc trò chuyện
  useEffect(() => {
    if (!selectedConvo) return;
    const markSeen = async () => {
      try {
        await markAsSeen();
      } catch (error) {
        console.error("Lỗi khi markAsSeen:", error);
      }
    };
    markSeen();
  }, [markAsSeen, selectedConvo]);

  // Tải danh sách bạn bè & lời mời khi mở tab Bạn bè
  useEffect(() => {
    if (activeTab === "friends") {
      getAllFriendRequests();
    }
  }, [activeTab, getAllFriendRequests]);

  const isChatTab = activeTab === "conversations";
  const isMobileDetailOpen =
    (isChatTab && Boolean(selectedConvo)) ||
    (activeTab === "profile" && Boolean(profileSection));
  const showMobileMain = isMobileDetailOpen || activeTab === "friends";

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#f4f6fc] dark:bg-slate-950 font-sans select-none antialiased">
      {/* Cột 1: Navigation Rail bên trái cùng (Hiển thị trên Desktop & Tablet) */}
      <AppSideNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenAddFriend={() => setOpenAddFriendModal(true)}
        onOpenFriendRequests={() => setOpenFriendRequestDialog(true)}
      />

      {/* Cột 2: Sidebar theo tab đang chọn (chỉ dùng cho Chat và Hồ sơ) */}
      {/* Trên Mobile: Ẩn khi đang mở màn hình chi tiết ở Cột 3 */}
      {(activeTab === "conversations" || activeTab === "profile") && (
        <div
          className={`relative h-full ${isMobileDetailOpen ? "hidden md:flex" : "flex w-full md:w-auto"
            }`}
        >
          {activeTab === "conversations" && (
            <ChatSidebar
              onOpenNewMessageDialog={() => setOpenNewMessageModal(true)}
            />
          )}

          {activeTab === "profile" && (
            <ProfileSidebarPanel
              activeSection={profileSection}
              onSelectSection={setProfileSection}
            />
          )}
        </div>
      )}

      {!isMobileDetailOpen && (
        <AppBottomNav activeTab={activeTab} onTabChange={setActiveTab} />
      )}

      {/* Cột 3: Khu vực cửa sổ chính (Main Window Area) */}
      {/* Trên Mobile: Hiển thị khi mở màn hình chi tiết hoặc đang ở tab Mọi người */}
      <main
        className={`flex-1 h-full min-w-0 ${showMobileMain ? "flex flex-col" : "hidden md:flex flex-col"
          }`}
      >
        {isChatTab && selectedConvo ? (
          <ChatWindow
            selectedConvo={selectedConvo}
            isInfoOpen={isInfoOpen}
            onToggleInfo={() => setIsInfoOpen(!isInfoOpen)}
          />
        ) : activeTab === "friends" ? (
          <PeopleView onStartChat={() => setActiveTab("conversations")} />
        ) : (
          <ChatWelcomeScreen
            activeTab={activeTab}
            profileSection={profileSection ?? "appearance"}
            onBackProfile={() => setProfileSection(null)}
          />
        )}
      </main>

      {/* Cột 4: Thông tin hội thoại bên phải (Right Info Panel) */}
      {/* Trên Desktop: Hiển thị dạng cột song song nếu isInfoOpen = true */}
      {isChatTab && selectedConvo && isInfoOpen && (
        <div className="hidden lg:flex h-full">
          <ConversationInfoPanel
            conversation={selectedConvo}
            onClose={() => setIsInfoOpen(false)}
          />
        </div>
      )}

      {/* Trên Mobile / Tablet nhỏ: Drawer / Modal trượt ra khi bấm Info */}
      {isChatTab && selectedConvo && isInfoOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-sm h-full bg-white dark:bg-slate-900 shadow-2xl animate-in slide-in-from-right duration-200">
            <ConversationInfoPanel
              conversation={selectedConvo}
              onClose={() => setIsInfoOpen(false)}
            />
          </div>
        </div>
      )}

      <AddFriendModal
        open={openAddFriendModal}
        onOpenChange={setOpenAddFriendModal}
      />
      <FriendRequestDialog
        open={openFriendRequestDialog}
        setOpen={setOpenFriendRequestDialog}
      />

      {/* Modal thêm tin nhắn mới */}
      <Dialog open={openNewMessageModal} onOpenChange={setOpenNewMessageModal}>
        <NewMessageDialog onClose={() => setOpenNewMessageModal(false)} />
      </Dialog>

      {/* Hộp thoại thông tin cá nhân (dùng cho tab profile trên Mobile) */}
      <ProfileDialog open={openProfileModal} setOpen={setOpenProfileModal} />
    </div>
  );
};

export default ChatAppPage;
