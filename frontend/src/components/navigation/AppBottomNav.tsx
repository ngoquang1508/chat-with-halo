
import React from "react";
import { CircleUserRound, MessagesSquare, UsersRound } from "lucide-react";
import { useChatStore } from "@/stores/useChatStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { useFriendStore } from "@/stores/useFriendStore";
import type { NavMobileTab } from "@/types/navigation";

interface AppBottomNavProps {
  activeTab: NavMobileTab;
  onTabChange: (tab: NavMobileTab) => void;
}

/**
 * Thanh điều hướng đáy màn hình dành riêng cho thiết bị Di Động (Mobile)
 * Responsive hiển thị cố định ở chân trang khi dùng trên điện thoại
 */
export const AppBottomNav: React.FC<AppBottomNavProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { user } = useAuthStore();
  const { conversations } = useChatStore();
  const { unreadRequestCount } = useFriendStore();

  const totalUnreadMessages = conversations.reduce(
    (total, c) => total + (user ? c.unreadCounts?.[user._id] || 0 : 0),
    0,
  );

  // Xác định vị trí tab đang active
  const tabs: readonly NavMobileTab[] = [
    "conversations",
    "friends",
    "profile",
  ];
  const activeIndex = Math.max(0, tabs.indexOf(activeTab));

  const getTabClass = (tab: NavMobileTab) =>
    `relative z-10 flex flex-col items-center justify-center flex-1 h-[94%] gap-1 rounded-full transition-all duration-300 ease-out cursor-pointer ${activeTab === tab
      ? "text-indigo-600 dark:text-white"
      : "text-slate-500 dark:text-slate-300"
    }`;

  return (
    <div className="md:hidden fixed bottom-2 left-4 right-4 h-16 mx-0 z-40">
      <nav
        className="
          relative isolate overflow-hidden
          h-full px-1
          flex items-center justify-evenly
          rounded-full
          backdrop-blur-xs backdrop-saturate-150
          bg-white/35 dark:bg-white/[0.06]
          border border-white/50 dark:border-white/10
          shadow-sm
          transition-all duration-300 ease-out
        "
      >
        {/* Hiệu ứng nền cho tab đang active */}
        <div
          className="
            absolute top-1 bottom-1 left-1
            w-[calc((100%-0.5rem)/3)]
            rounded-full
            backdrop-blur-xl
            border border-white/40 dark:border-white/10
            shadow-[0_2px_12px_rgba(88,101,242,0.12)]
            pointer-events-none
            transition-transform duration-300 ease-in-out
          "
          style={{
            transform: `translateX(${activeIndex * 100}%)`,
          }}
        />

        {/* Tab conversations */}
        <button
          type="button"
          aria-label="Tin nhắn"
          aria-current={activeTab === "conversations" ? "page" : undefined}
          onClick={() => onTabChange("conversations")}
          className={getTabClass("conversations")}
        >
          <div className="relative">
            <div className="flex flex-col items-center gap-1">
              <MessagesSquare className="size-5" />
              <span className="text-[11px]">Đoạn chat</span>
            </div>

            {totalUnreadMessages > 0 && (
              <span className="absolute -top-1 right-0 min-w-[16px] h-4 px-1 text-[9px] font-bold text-white bg-rose-500 rounded-full flex items-center justify-center">
                {totalUnreadMessages > 99 ? "99+" : totalUnreadMessages}
              </span>
            )}
          </div>
        </button>

        {/* Tab mọi người */}
        <button
          type="button"
          aria-label="Mọi người"
          aria-current={activeTab === "friends" ? "page" : undefined}
          onClick={() => onTabChange("friends")}
          className={getTabClass("friends")}
        >
          <div className="relative">
            <div className="flex flex-col items-center gap-1">
              <UsersRound className="size-5" />
              <span className="text-[11px]">Mọi người</span>
            </div>

            {unreadRequestCount > 0 && (
              <span className="absolute -top-1 right-0 min-w-[16px] h-4 px-1 text-[9px] font-bold text-white bg-amber-500 rounded-full flex items-center justify-center">
                {unreadRequestCount > 99 ? "99+" : unreadRequestCount}
              </span>
            )}
          </div>
        </button>

        {/* Tab profile */}
        <button
          type="button"
          aria-label="Trang cá nhân"
          onClick={() => onTabChange("profile")}
          aria-current={activeTab === "profile" ? "page" : undefined}
          className={getTabClass("profile")}
        >
          <div className="flex flex-col items-center gap-1">
            <CircleUserRound className="size-5" />
            <span className="text-[11px]">Cá nhân</span>
          </div>
        </button>
      </nav>
    </div>
  );
};
