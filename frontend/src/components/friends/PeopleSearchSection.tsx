
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useFriendStore } from "@/stores/useFriendStore";
import { friendService } from "@/services/friendService";
import UserAvatar from "@/components/common/UserAvatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Friend, FriendRequest, FriendSuggestion, User } from "@/types/user";

const SEARCH_COOLDOWN_MS = 1000;

export interface PeopleSearchSectionProps {
  friends: Friend[];
  pendingReceived: FriendRequest[];
  receivedList: FriendRequest[];
  sentList: FriendRequest[];
  processingRequestId: string | null;
  onAccept: (requestId: string) => void;
  onDecline: (requestId: string) => void;
}

export const PeopleSearchSection: React.FC<PeopleSearchSectionProps> = ({
  friends,
  pendingReceived,
  receivedList,
  sentList,
  onAccept,
  onDecline,
}) => {
  const { searchUsers, addFriend, loading } = useFriendStore();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [sentRemoteIds, setSentRemoteIds] = useState<string[]>([]);
  const [sendingRemoteId, setSendingRemoteId] = useState<string | null>(null);

  const [acceptedRequestIds, setAcceptedRequestIds] = useState<string[]>([]);
  const [acceptingRequestId, setAcceptingRequestId] = useState<string | null>(null);

  const [suggestions, setSuggestions] = useState<FriendSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(true);
  const [suggestionsError, setSuggestionsError] = useState(false);
  const [suggestionsAttempt, setSuggestionsAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setSuggestionsLoading(true);
    setSuggestionsError(false);
    friendService.getSuggestions()
      .then((result) => {
        if (active) setSuggestions(result);
      })
      .catch((error) => {
        console.error("Lỗi tải gợi ý bạn bè:", error);
        if (active) setSuggestionsError(true);
      })
      .finally(() => {
        if (active) setSuggestionsLoading(false);
      });
    return () => { active = false; };
  }, [suggestionsAttempt]);

  const [searchedUsers, setSearchedUsers] = useState<User[]>([]);
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [hasSearchedRemote, setHasSearchedRemote] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const isSearchingRef = useRef(false);
  const lastSearchAtRef = useRef(0);

  useEffect(() => {
    if (isSearchOpen) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 120);
      return () => clearTimeout(timer);
    }
  }, [isSearchOpen]);

  const normalizedQuery = searchQuery.trim().replace(/^@/, "");

  // Lọc những người không phải bạn bè
  const nonFriendSearchResults = useMemo(() => {
    const friendIds = new Set(friends.map((f) => String(f._id)));

    return searchedUsers.filter(
      (user) => !friendIds.has(String(user._id)),
    );
  }, [searchedUsers, friends]);

  const visibleSuggestions = useMemo(() => {
    const excludedIds = new Set([
      ...friends.map((friend) => String(friend._id)),
      ...receivedList
        .filter((request) => (request.status ?? "pending") === "pending" || request.status === "declined")
        .map((request) => String(request.from?._id)),
      ...sentList
        .filter((request) => (request.status ?? "pending") === "pending" || request.status === "declined")
        .map((request) => String(request.to?._id)),
      ...sentRemoteIds,
    ]);
    return suggestions.filter((user) => !excludedIds.has(String(user._id)));
  }, [suggestions, friends, receivedList, sentList, sentRemoteIds]);
  const displayedUsers = hasSearchedRemote ? nonFriendSearchResults : visibleSuggestions;

  // Tìm kiếm người dùng trên server
  const handleRemoteSearch = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!normalizedQuery || isSearchingRef.current) return;

    if (hasSearchedRemote && normalizedQuery === submittedQuery) return;

    const now = Date.now();

    if (now - lastSearchAtRef.current < SEARCH_COOLDOWN_MS) {
      toast.info("Bạn thao tác quá nhanh, vui lòng thử lại sau giây lát");
      return;
    }

    isSearchingRef.current = true;
    setIsSearching(true);
    lastSearchAtRef.current = now;

    try {
      const foundList = await searchUsers(normalizedQuery);

      setSearchedUsers(foundList);
      setSubmittedQuery(normalizedQuery);
      setHasSearchedRemote(true);
    } catch (error) {
      console.error("Lỗi tìm kiếm người dùng:", error);
      toast.error("Không thể tìm kiếm người dùng. Vui lòng thử lại!");
    } finally {
      isSearchingRef.current = false;
      setIsSearching(false);
    }
  };

  // Mở / đóng tìm kiếm
  const handleToggleSearch = () => {
    if (isSearchOpen) {
      setIsSearchOpen(false);
      setSearchQuery("");
      setSearchedUsers([]);
      setSubmittedQuery("");
      setHasSearchedRemote(false);
    } else {
      setIsSearchOpen(true);
    }
  };

  // Gửi lời mời kết bạn
  const handleAddRemoteUser = async (userId: string) => {
    if (sendingRemoteId) return;

    setSendingRemoteId(userId);

    try {
      const res = await addFriend(userId, "");

      if (res.status === "success") {
        // Cập nhật trạng thái ngay lập tức
        setSentRemoteIds((prev) =>
          prev.includes(String(userId))
            ? prev
            : [...prev, String(userId)],
        );

        toast.success(res.resultMessage);
      } else {
        toast.error(res.resultMessage);
      }
    } catch (error) {
      console.error("Lỗi khi gửi lời mời kết bạn:", error);
      toast.error("Không thể gửi lời mời kết bạn. Vui lòng thử lại!");
    } finally {
      setSendingRemoteId(null);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (acceptingRequestId) return;

    setAcceptingRequestId(requestId);

    setAcceptedRequestIds((prev) =>
      prev.includes(requestId) ? prev : [...prev, requestId],
    );

    try {
      await onAccept(requestId);
    } catch (error) {
      console.error("Lỗi khi xác nhận lời mời:", error);

      // Nếu thất bại thì khôi phục nút cũ
      setAcceptedRequestIds((prev) =>
        prev.filter((id) => id !== requestId),
      );

      toast.error("Không thể xác nhận lời mời kết bạn!");
    } finally {
      setAcceptingRequestId(null);
    }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-[#5865F2]" />

          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Những người bạn có thể biết
          </h2>
        </div>

        <button
          type="button"
          onClick={handleToggleSearch}
          aria-label={isSearchOpen ? "Đóng tìm kiếm" : "Tìm kiếm bạn mới"}
          aria-expanded={isSearchOpen}
          className={cn(
            "size-9 rounded-full flex items-center justify-center",
            "transition-all duration-300 shrink-0 cursor-pointer",
            isSearchOpen
              ? "rotate-90"
              : "text-slate-600 dark:text-slate-300",
          )}
        >
          {isSearchOpen ? (
            <X className="size-4" />
          ) : (
            <Search className="size-4" />
          )}
        </button>
      </div>

      {/* Thanh Search mở rộng */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-350 ease-in-out",
          isSearchOpen
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0 pointer-events-none",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <form
            onSubmit={handleRemoteSearch}
            className="flex gap-2 pt-0.5 pb-1"
          >
            <div className="relative flex-1">
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);

                  if (!e.target.value.trim()) {
                    setHasSearchedRemote(false);
                    setSearchedUsers([]);
                    setSubmittedQuery("");
                  }
                }}
                placeholder="Tìm theo tên người dùng ..."
                className={cn(
                  "pl-5 pr-9 h-10 rounded-full",
                  "backdrop-blur-xl backdrop-saturate-150",
                  "border shadow-sm",
                  "transition-all duration-300 ease-out",
                  "bg-white/35 dark:bg-white/[0.06]",
                  "text-sm",
                  "text-slate-800 dark:text-slate-100",
                  "border-white/50 dark:border-white/10",
                  "placeholder:text-slate-400 dark:placeholder:text-slate-500",
                  "focus-visible:ring-0 focus-visible:ring-offset-0",
                  "focus-visible:border-white/70 dark:focus-visible:border-white/20",
                )}
              />

              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchedUsers([]);
                    setSubmittedQuery("");
                    setHasSearchedRemote(false);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <Button
              type="submit"
              disabled={
                isSearching ||
                loading ||
                !normalizedQuery ||
                (hasSearchedRemote && normalizedQuery === submittedQuery)
              }
              aria-label="Tìm kiếm"
              className="h-10 w-10 rounded-full bg-[#5865F2] hover:bg-indigo-600 text-white shrink-0 cursor-pointer transition-colors duration-200 disabled:opacity-40 disabled:bg-slate-200 disabled:text-slate-400 dark:disabled:bg-slate-800 dark:disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              {isSearching ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Search className="size-3.5" />
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* Gợi ý hoặc kết quả tìm kiếm người dùng */}
      {!hasSearchedRemote && suggestionsLoading ? (
        <div role="status" className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Loader2 className="size-4 animate-spin" /> Đang tải gợi ý bạn bè...
        </div>
      ) : !hasSearchedRemote && suggestionsError ? (
        <div role="alert" className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          Không thể tải gợi ý bạn bè.
          <Button type="button" variant="outline" size="sm" onClick={() => setSuggestionsAttempt((attempt) => attempt + 1)}>
            Thử lại
          </Button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {hasSearchedRemote && nonFriendSearchResults.length > 0 && (
            <p className="text-xs font-bold tracking-wider text-slate-500 dark:text-slate-400">
              Tìm thấy {nonFriendSearchResults.length} kết quả tìm kiếm cho "
              {submittedQuery}"
            </p>
          )}

          {displayedUsers.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {displayedUsers.map((foundUser, index) => {
                const userId = String(foundUser._id);

                const receivedRequest = pendingReceived.find(
                  (req) => String(req.from?._id) === userId,
                );

                const isAccepted = acceptedRequestIds.includes(
                  String(receivedRequest?._id),
                );

                const isRequestSent =
                  sentRemoteIds.includes(userId) ||
                  sentList.some(
                    (request) =>
                      String(request.to?._id) === userId &&
                      (request.status ?? "pending") === "pending",
                  );

                return (
                  <div
                    key={userId}
                    className={cn(
                      "flex flex-col justify-between gap-3.5 p-4 rounded-2xl",
                      "bg-white/95 dark:bg-slate-900/95",
                      "border border-indigo-200/80 dark:border-indigo-800/60 shadow-xs",
                      "animate-in fade-in slide-in-from-bottom-2 duration-300 fill-mode-both",
                    )}
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <UserAvatar
                        type="sidebar"
                        name={foundUser.displayName}
                        avatarUrl={foundUser.avatarUrl}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                          {foundUser.displayName}
                        </p>

                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          @{foundUser.username}
                        </p>

                        {"mutualFriendsCount" in foundUser && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                            {foundUser.mutualFriendsCount} bạn chung
                          </p>
                        )}

                        {foundUser.bio && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                            {foundUser.bio}
                          </p>
                        )}
                      </div>
                    </div>

                    {receivedRequest ? (
                      isAccepted ? (
                        <span className="flex h-9 w-full items-center justify-center rounded-xl bg-emerald-50 text-xs font-semibold text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                          Hai bạn đã là bạn bè
                        </span>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            type="button"
                            disabled={Boolean(acceptingRequestId)}
                            onClick={() => handleAcceptRequest(receivedRequest._id)}
                            className="h-9 rounded-xl bg-[#5865F2] text-xs font-semibold text-white hover:bg-indigo-600"
                          >
                            {acceptingRequestId === receivedRequest._id ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              "Xác nhận"
                            )}
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            disabled={Boolean(acceptingRequestId)}
                            onClick={() => onDecline(receivedRequest._id)}
                            className="h-9 rounded-xl text-xs font-semibold"
                          >
                            Từ chối
                          </Button>
                        </div>
                      )
                    ) : isRequestSent ? (
                      <span className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-medium">
                        Đã gửi lời mời
                      </span>
                    ) : (
                      <Button
                        type="button"
                        disabled={Boolean(sendingRemoteId)}
                        onClick={() => handleAddRemoteUser(foundUser._id)}
                        className="w-full h-9 rounded-xl bg-[#5865F2] hover:bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        {sendingRemoteId === foundUser._id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          "Thêm bạn bè"
                        )}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
              {hasSearchedRemote ? (
                <>Không tìm thấy kết quả nào liên quan đến{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    "{submittedQuery}"
                  </span>.
                </>
              ) : "Chưa có gợi ý bạn bè nào."}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default PeopleSearchSection;
