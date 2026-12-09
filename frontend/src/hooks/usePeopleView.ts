
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useFriendStore } from "@/stores/useFriendStore";
import { useChatStore } from "@/stores/useChatStore";
import { useSocketStore } from "@/stores/useSocketStore";
import type { PeopleTab } from "@/components/friends/PeopleView/PeopleTabs";

interface UsePeopleViewProps {
    onStartChat?: () => void;
}

const PAGE_SIZE = 6;

export const usePeopleView = ({ onStartChat }: UsePeopleViewProps) => {
    const {
        friends,
        receivedList,
        sentList,
        acceptRequest,
        declineRequest,
    } = useFriendStore();

    const { createConversation, fetchMessages } = useChatStore();
    const { onlineUsers } = useSocketStore();

    const [activeTab, setActiveTab] = useState<PeopleTab>("online");

    const [processingRequestId, setProcessingRequestId] =
        useState<string | null>(null);
    const [acceptedRequestIds, setAcceptedRequestIds] = useState<string[]>([]);

    const [onlineLimit, setOnlineLimit] = useState(PAGE_SIZE);
    const [allFriendsLimit, setAllFriendsLimit] = useState(PAGE_SIZE);
    const [requestsLimit, setRequestsLimit] = useState(PAGE_SIZE);

    const onlineUserIds = useMemo(
        () => new Set(onlineUsers),
        [onlineUsers],
    );

    const onlineFriendsList = useMemo(
        () => friends.filter((friend) => onlineUserIds.has(friend._id)),
        [friends, onlineUserIds],
    );

    const pendingReceived = useMemo(
        () =>
            receivedList.filter(
                (req) => (req.status ?? "pending") === "pending",
            ),
        [receivedList],
    );

    const requestList = useMemo(
        () =>
            receivedList.filter(
                (req) =>
                    (req.status ?? "pending") === "pending" ||
                    acceptedRequestIds.includes(req._id),
            ),
        [receivedList, acceptedRequestIds],
    );

    const visibleOnlineFriends = onlineFriendsList.slice(0, onlineLimit);
    const visibleAllFriends = friends.slice(0, allFriendsLimit);
    const visibleRequests = requestList.slice(0, requestsLimit);

    const handleOpenChat = async (friendId: string) => {
        await createConversation("direct", "", [friendId]);
        await fetchMessages();
        onStartChat?.();
    };

    const handleAccept = async (requestId: string) => {
        setProcessingRequestId(requestId);

        try {
            await acceptRequest(requestId);
            setAcceptedRequestIds((prev) =>
                prev.includes(requestId) ? prev : [...prev, requestId],
            );
            toast.success("Đã chấp nhận lời mời kết bạn");
        } finally {
            setProcessingRequestId(null);
        }
    };

    const handleDecline = async (requestId: string) => {
        setProcessingRequestId(requestId);

        try {
            await declineRequest(requestId);
            toast.info("Đã từ chối lời mời kết bạn");
        } finally {
            setProcessingRequestId(null);
        }
    };

    const loadMoreOnline = () => {
        setOnlineLimit((prev) => prev + PAGE_SIZE);
    };

    const loadMoreFriends = () => {
        setAllFriendsLimit((prev) => prev + PAGE_SIZE);
    };

    const loadMoreRequests = () => {
        setRequestsLimit((prev) => prev + PAGE_SIZE);
    };

    return {
        friends,
        receivedList,
        sentList,
        onlineUsers,
        onlineFriendsList,
        pendingReceived,
        requestList,

        activeTab,
        setActiveTab,
        processingRequestId,

        visibleOnlineFriends,
        visibleAllFriends,
        visibleRequests,

        handleOpenChat,
        handleAccept,
        handleDecline,

        loadMoreOnline,
        loadMoreFriends,
        loadMoreRequests,
    };
};
