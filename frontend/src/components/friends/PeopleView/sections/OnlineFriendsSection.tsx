import React from "react";
import FriendItemCard from "../../FriendItemCard";
import LoadMoreButton from "../LoadMoreButton";

type Friend = React.ComponentProps<typeof FriendItemCard>["friend"];

interface OnlineFriendsSectionProps {
    friends: Friend[];
    visibleFriends: Friend[];
    onOpenChat: React.ComponentProps<typeof FriendItemCard>["onOpenChat"];
    onLoadMore: () => void;
}

const OnlineFriendsSection: React.FC<OnlineFriendsSectionProps> = ({
    friends,
    visibleFriends,
    onOpenChat,
    onLoadMore,
}) => {
    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-emerald-500" />

                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Bạn bè đang hoạt động
                    </h2>
                </div>

                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {friends.length > 0 && `${friends.length} bạn`}
                </span>
            </div>

            {friends.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
                    Hiện chưa có bạn bè nào đang trực tuyến.
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {visibleFriends.map((friend) => (
                            <FriendItemCard
                                key={friend._id}
                                friend={friend}
                                isOnline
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

export default OnlineFriendsSection;