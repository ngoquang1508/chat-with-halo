import React from "react";
import { SquarePen } from "lucide-react";

interface ChatSidebarHeaderProps {
  onOpenNewMessageDialog: () => void;
}

export const ChatSidebarHeader: React.FC<ChatSidebarHeaderProps> = ({
  onOpenNewMessageDialog,
}) => {
  return (
    <div className="flex flex-col gap-2 p-4 pb-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Đoạn chat
          </h2>
        </div>

        {/* Cụm nút công cụ*/}
        <div className="flex items-center gap-1.5">
          {/* Nút tạo tin nhắn mới */}
          <button
            type="button"
            onClick={onOpenNewMessageDialog}
            title="Tạo tin nhắn mới"
            className="size-9 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <SquarePen className="size-4.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
