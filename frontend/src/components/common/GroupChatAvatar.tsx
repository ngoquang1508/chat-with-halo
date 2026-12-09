import type { Participant } from "@/types/chat";
import UserAvatar from "./UserAvatar";
import { Ellipsis } from "lucide-react";

interface GroupChatAvatarProps {
  participants: Participant[];
  type: "chat" | "sidebar";
}

const GroupChatAvatar = ({ participants, type }: GroupChatAvatarProps) => {
  if (type === "sidebar") {
    if (participants.length <= 1) {
      const member = participants[0];
      return (
        <UserAvatar
          type="sidebar"
          name={member?.displayName ?? "Nhóm"}
          avatarUrl={member?.avatarUrl ?? undefined}
        />
      );
    }

    return (
      <div className="grid size-10 shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-full bg-muted">
        {participants.slice(0, 3).map((member, index) => (
          <UserAvatar
            key={member._id ?? index}
            type="sidebar"
            name={member.displayName}
            avatarUrl={member.avatarUrl ?? undefined}
            className={participants.length === 2
              ? "row-span-2 !h-full !w-5 !rounded-none !text-[10px]"
              : participants.length === 3 && index === 2
                ? "col-span-2 !h-5 !w-full !rounded-none !text-[10px]"
                : "!size-5 !rounded-none !text-[10px]"}
          />
        ))}
        {participants.length > 3 && (
          <div className="flex size-5 items-center justify-center bg-muted text-muted-foreground">
            <Ellipsis className="size-4" />
          </div>
        )}
      </div>
    );
  }

  const avatars = [];
  const limit = Math.min(participants.length, 3);

  for (let i = 0; i < limit; i++) {
    const member = participants[i];
    avatars.push(
      <UserAvatar
        key={i}
        type={type}
        name={member.displayName}
        avatarUrl={member.avatarUrl ?? undefined}
      />
    );
  }

  return (
    <div className="relative flex -space-x-2 *:data-[slot=avatar]:ring-background *:data-[slot=avatar]:ring-2">
      {avatars}

      {/* nếu nhiều hơn 4 avatar thì render dấu ... */}
      {participants.length > limit && (
        <div className="flex items-center z-10 justify-center size-8 rounded-full bg-muted ring-2 ring-background text-muted-foreground">
          <Ellipsis className="size-4" />
        </div>
      )}
    </div>
  );
};

export default GroupChatAvatar;
