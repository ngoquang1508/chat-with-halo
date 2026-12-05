
import React from "react";
import {
  Palette,
  UserRound,
  Shield,
  LogOut,
  ChevronRight,
} from "lucide-react";
import type { ProfileSection } from "@/types/navigation";
import { Button } from "../ui/button";
import { LogoutConfirmDialog } from "@/components/dialogs/LogoutConfirmDialog";
import { cn } from "@/lib/utils";

interface ProfileSidebarPanelProps {
  activeSection: ProfileSection | null;
  onSelectSection: (section: ProfileSection) => void;
}

/**
 * Sidebar danh mục Cài đặt & Tài khoản (Cột 2)
 */
export const ProfileSidebarPanel: React.FC<ProfileSidebarPanelProps> = ({
  activeSection,
  onSelectSection,
}) => {
  const settingItems: {
    id: ProfileSection;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: "appearance",
      label: "Giao diện & Chủ đề",
      icon: <Palette className="size-4" />,
    },
    {
      id: "account",
      label: "Tài khoản & Hồ sơ",
      icon: <UserRound className="size-4" />,
    },
    {
      id: "privacy",
      label: "Quyền riêng tư & Bảo mật",
      icon: <Shield className="size-4" />,
    },
  ];

  return (
    <div className="relative flex h-full w-full flex-shrink-0 select-none flex-col justify-between overflow-hidden border-r border-slate-200/70 bg-[#f8f9fd] dark:border-slate-800 dark:bg-slate-900/90 md:w-[340px] lg:w-[360px]">
      <div>
        {/* Header */}
        <div className="px-4 pt-4 pb-2">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Cài đặt
          </h2>
        </div>

        {/* Danh mục cài đặt */}
        <nav className="mt-4 space-y-2 px-4">
          {settingItems.map((item) => {
            const isActive = activeSection === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex h-18 sm:h-14 w-full items-center justify-between",
                  "rounded-2xl border px-3.5",
                  "text-sm font-medium",
                  "transition-colors duration-200 ease-in-out",
                  "cursor-pointer",
                  isActive
                    ? "border-[#5865F2] bg-[#5865F2] text-white shadow-sm shadow-indigo-500/25"
                    : "border-slate-200/60 bg-white/80 text-slate-700 hover:bg-white dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800",
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-xl",
                      "transition-colors duration-200",
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300",
                    )}
                  >
                    {item.icon}
                  </span>

                  <span className="truncate">{item.label}</span>
                </div>

                <ChevronRight
                  className={cn(
                    "size-4 shrink-0 transition-colors duration-200 md:hidden",
                    isActive ? "text-white/80" : "text-slate-400",
                  )}
                />
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer: Đăng xuất */}
      <div className="px-4 pb-22 md:pb-4">
        <LogoutConfirmDialog>
          <Button
            type="button"
            variant="outline"
            className="
              flex h-12 w-full items-center justify-center gap-2
              rounded-2xl border border-slate-200/70
              px-3 py-5 text-sm font-medium
              text-slate-500 transition-colors duration-200
              hover:bg-rose-50 hover:text-rose-600
              dark:border-slate-700/70 dark:text-slate-400
              dark:hover:bg-rose-950/30 dark:hover:text-rose-400
              cursor-pointer
            "
          >
            <LogOut className="size-4" />
            <span>Đăng xuất</span>
          </Button>
        </LogoutConfirmDialog>
      </div>
    </div>
  );
};
