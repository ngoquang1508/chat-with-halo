
import React from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import PeopleSearchSection from "@/components/friends/PeopleSearchSection";

import PeopleHeader from "./PeopleHeader";
import OnlineFriendsSection from "./sections/OnlineFriendsSection";
import AllFriendsSection from "./sections/AllFriendsSection";
import FriendRequestsSection from "./sections/FriendRequestsSection";
import { usePeopleView } from "@/hooks/usePeopleView";
import { useAuthStore } from "@/stores/useAuthStore";

interface PeopleViewProps {
  onStartChat?: () => void;
}

export const PeopleView: React.FC<PeopleViewProps> = ({
  onStartChat,
}) => {
  const people = usePeopleView({ onStartChat });
  const userId = useAuthStore((state) => state.user?._id);
  const headerRef = React.useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = React.useState(110);

  React.useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const updateHeight = () => {
      setHeaderHeight(Math.round(el.getBoundingClientRect().height));
    };

    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const searchSection = (
    <PeopleSearchSection
      key={userId}
      friends={people.friends}
      pendingReceived={people.pendingReceived}
      receivedList={people.receivedList}
      sentList={people.sentList}
      processingRequestId={people.processingRequestId}
      onAccept={people.handleAccept}
      onDecline={people.handleDecline}
    />
  );

  return (
    <div className="flex flex-col w-full h-full bg-background relative overflow-hidden border-l border-border/50">
      {/* Nền lưới */}
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.08] pointer-events-none text-foreground/10"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <PeopleHeader
        headerRef={headerRef}
        activeTab={people.activeTab}
        setActiveTab={people.setActiveTab}
        onlineCount={people.onlineFriendsList.length}
        pendingCount={people.pendingReceived.length}
      />

      <ScrollArea className="relative z-0 flex-1 min-h-0" scrollBarTopOffset={headerHeight}>
        <div
          className="max-w-5xl mx-auto px-4 md:px-6 pb-24 md:pb-8 space-y-7"
          style={{ paddingTop: headerHeight + 20 }}
        >

          {people.activeTab === "online" && (
            <>
              <OnlineFriendsSection
                friends={people.onlineFriendsList}
                visibleFriends={people.visibleOnlineFriends}
                onOpenChat={people.handleOpenChat}
                onLoadMore={people.loadMoreOnline}
              />

              {searchSection}
            </>
          )}

          {people.activeTab === "all" && (
            <AllFriendsSection
              friends={people.friends}
              visibleFriends={people.visibleAllFriends}
              onlineUsers={people.onlineUsers}
              onOpenChat={people.handleOpenChat}
              onLoadMore={people.loadMoreFriends}
            />
          )}

          {people.activeTab === "requests" && (
            <>
              <FriendRequestsSection
                requests={people.requestList}
                visibleRequests={people.visibleRequests}
                processingRequestId={people.processingRequestId}
                onAccept={people.handleAccept}
                onDecline={people.handleDecline}
                onLoadMore={people.loadMoreRequests}
              />

              {searchSection}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default PeopleView;
