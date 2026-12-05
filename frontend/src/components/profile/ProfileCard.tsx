import type { User } from "@/types/user";
import { Card, CardContent } from "../ui/card";
import UserAvatar from "../common/UserAvatar";
import { Badge } from "../ui/badge";
import { cn } from "@/lib/utils";
import { useSocketStore } from "@/stores/useSocketStore";
import AvatarUploader from "./AvatarUploader";
import profileBg from "@/assets/images/backgrounds/hinh-anh-canh-dong-lua-xanh.webp";

interface ProfileCardProps {
  user: User | null;
}

const ProfileCard = ({ user }: ProfileCardProps) => {
  const { onlineUsers } = useSocketStore();

  if (!user) return null;

  const bio = user.bio || "Will code for food 💻";
  const isOnline = onlineUsers.includes(user._id);

  return (
    <Card className="relative isolate overflow-hidden border-0 p-0 shadow-sm">
      {/* Background image */}
      <div
        className="absolute inset-0 -z-10 bg-cover bg-center"
        style={{ backgroundImage: `url(${profileBg})` }}
      />

      {/* Overlay */}
      <div className="absolute inset-0 -z-10 bg-white/75 dark:bg-slate-950/75" />

      {/* Content */}
      <CardContent className="relative z-10 flex flex-col items-center gap-4 p-6 sm:flex-row sm:gap-6 sm:p-7">
        <div className="relative shrink-0">
          <UserAvatar
            type="profile"
            name={user.displayName}
            avatarUrl={user.avatarUrl ?? undefined}
            className="ring-1 ring-white/90 shadow-lg sm:rounded-xs"
          />

          <AvatarUploader />
        </div>

        {/* User info */}
        <div className="min-w-0 flex-1 space-y-2 text-center sm:text-left">
          <h1 className="truncate text-xl font-semibold tracking-tight sm:text-2xl">
            {user.displayName}
          </h1>

          <p className="mx-auto max-w-lg text-xs opacity-75 line-clamp-2 sm:mx-0">
            "{bio}"
          </p>

          {/* Status */}
          <Badge
            className={cn(
              "mx-auto flex w-fit items-center justify-center gap-1.5 border-0 px-3 py-1 capitalize sm:mx-0",
              isOnline
                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                isOnline ? "bg-emerald-500" : "bg-slate-400"
              )}
            />

            {isOnline ? "online" : "offline"}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileCard;
