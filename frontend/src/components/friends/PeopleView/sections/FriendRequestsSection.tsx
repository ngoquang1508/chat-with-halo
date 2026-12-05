
import React from "react";
import RequestItemCard from "../../RequestItemCard";
import LoadMoreButton from "../LoadMoreButton";

type FriendRequest = React.ComponentProps<typeof RequestItemCard>["request"];

interface FriendRequestsSectionProps {
    requests: FriendRequest[];
    visibleRequests: FriendRequest[];
    processingRequestId: string | null;
    onAccept: (requestId: string) => void;
    onDecline: (requestId: string) => void;
    onLoadMore: () => void;
}

const FriendRequestsSection: React.FC<FriendRequestsSectionProps> = ({
    requests,
    visibleRequests,
    processingRequestId,
    onAccept,
    onDecline,
    onLoadMore,
}) => {
    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Lời mời kết bạn
                </h2>

                {requests.length > 0 && (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {requests.length} lời mời
                    </span>
                )}
            </div>

            {requests.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
                    Hiện chưa có lời mời kết bạn nào.
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {visibleRequests.map((req) => (
                            <RequestItemCard
                                key={req._id}
                                request={req}
                                isBusy={processingRequestId === req._id}
                                onAccept={onAccept}
                                onDecline={onDecline}
                            />
                        ))}
                    </div>

                    <LoadMoreButton
                        remaining={requests.length - visibleRequests.length}
                        onClick={onLoadMore}
                    />
                </>
            )}
        </section>
    );
};

export default FriendRequestsSection;
