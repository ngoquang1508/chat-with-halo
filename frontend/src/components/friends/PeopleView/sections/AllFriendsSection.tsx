
import React from "react";
import { Users } from "lucide-react";
import FriendItemCard from "../../FriendItemCard";
import LoadMoreButton from "../LoadMoreButton";

type Friend = React.ComponentProps<typeof FriendItemCard>["friend"];
type OpenChatHandler = React.ComponentProps<typeof FriendItemCard>["onOpenChat"];

interface AllFriendsSectionProps {
    friends: Friend[];
    visibleFriends: Friend[];
    onlineUsers: string[];
    onOpenChat: OpenChatHandler;
    onLoadMore: () => void;
}

const AllFriendsSection: React.FC<AllFriendsSectionProps> = ({
    friends,
    visibleFriends,
    onlineUsers,
    onOpenChat,
    onLoadMore,
}) => {
    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Danh sách bạn bè
                </h2>

                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {friends.length > 0 && `${friends.length} bạn`}
                </span>
            </div>

            {friends.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-6 text-center bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/70 dark:border-slate-800">
                    <Users className="size-10 text-slate-300 dark:text-slate-700 mb-2.5" />

                    <p className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                        Chưa có bạn bè nào
                    </p>

                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Kết nối thêm bạn mới từ mục gợi ý hoặc tìm theo @username.
                    </p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {visibleFriends.map((friend) => (
                            <FriendItemCard
                                key={friend._id}
                                friend={friend}
                                isOnline={onlineUsers.includes(friend._id)}
                                onOpenChat={onOpenChat}
                            />
                        ))}
                    </div>

                    <LoadMoreButton
                        remaining={friends.length - visibleFriends.length}
                        onClick={onLoadMore}
                    />
                </>
            )}
        </section>
    );
};

export default AllFriendsSection;
