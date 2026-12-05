import React from "react";
import { ArrowLeft, Check, Moon, Sun } from "lucide-react";
import { useThemeStore } from "@/stores/useThemeStore";
import { useAuthStore } from "@/stores/useAuthStore";
import ProfileCard from "@/components/profile/ProfileCard";
import PersonalInfoForm from "@/components/profile/PersonalInfoForm";
import PreferencesForm from "@/components/profile/PreferencesForm";
import PrivacySettings from "@/components/profile/PrivacySettings";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { NavMobileTab, ProfileSection } from "@/types/navigation";

interface ChatWelcomeScreenProps {
  activeTab?: NavMobileTab;
  profileSection?: ProfileSection;
  onBackProfile?: () => void;
}

const PROFILE_META: Record<
  ProfileSection,
  { title: string }
> = {
  appearance: {
    title: "Giao diện & Trải nghiệm",
  },
  account: {
    title: "Tài khoản & Hồ sơ",
  },
  privacy: {
    title: "Quyền riêng tư & Bảo mật",
  },
};

/**
 * Màn hình Window dùng chung cho các tab:
 * - Chat / Nhóm (khi chưa chọn cuộc trò chuyện)
 * - Cài đặt / Hồ sơ (giao diện, tài khoản, bảo mật)
 */
const ChatWelcomeScreen: React.FC<ChatWelcomeScreenProps> = ({
  activeTab = "conversations",
  profileSection = "appearance",
  onBackProfile,
}) => {
  const { isDark, setTheme } = useThemeStore();
  const { user } = useAuthStore();

  const isPanelTab = activeTab === "profile";
  const headerMeta = PROFILE_META[profileSection];
  const handleBack = onBackProfile;

  const headerRef = React.useRef<HTMLElement>(null);
  const [headerHeight, setHeaderHeight] = React.useState(76);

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
  }, [isPanelTab]);

  return (
    <div className="flex flex-col w-full h-full bg-transparent">
      <div className="flex flex-col bg-background relative flex-1 overflow-hidden border-l border-border/50 transition-colors duration-500">
        {/* Nền lưới chuyển động (Animated Grid) dùng chung */}
        <div
          className="absolute inset-0 opacity-[0.4] dark:opacity-[0.1] pointer-events-none animate-grid-slow text-foreground/10"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        {isPanelTab ? (
          <>
            {/* Header dùng chung cho tab Cài đặt */}
            <header
              ref={headerRef}
              className="
                absolute top-0 inset-x-0 z-20
                flex items-center justify-between
                px-4 py-4 md:px-6
                bg-white/35 dark:bg-slate-900/40
                backdrop-blur-xs
                backdrop-saturate-150
                rounded-b-sm
                transition-colors duration-300
              "
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Quay lại"
                  className="md:hidden size-9 rounded-full flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ArrowLeft className="size-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-lg md:text-xl font-bold text-slate-900 dark:text-white truncate">
                    {headerMeta.title}
                  </h1>
                </div>
              </div>
            </header>

            {/* Nội dung theo tab */}
            <ScrollArea
              className="relative z-0 flex-1 min-h-0"
              scrollBarTopOffset={headerHeight}
            >
              <div
                className="max-w-4xl mx-auto px-4 md:px-6 pb-24 md:pb-6 space-y-6"
                style={{ paddingTop: headerHeight + 20 }}
              >
                {activeTab === "profile" &&
                  profileSection === "appearance" && (
                    <>
                      <div className="p-5 md:p-6 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-xs border border-slate-200/70 dark:border-slate-800 shadow-xs space-y-4">
                        <div>
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            Chế độ hiển thị
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Chuyển đổi nhanh giữa giao diện Sáng và Tối
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setTheme(false)}
                            className={`group text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${!isDark
                              ? "border-[#5865F2] bg-indigo-50/40 dark:bg-indigo-950/20"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                              }`}
                          >
                            <div className="h-24 rounded-xl bg-[#f4f6fc] border border-slate-200 p-3 mb-3 flex flex-col justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-rose-400" />
                                <span className="size-2 rounded-full bg-amber-400" />
                                <span className="size-2 rounded-full bg-emerald-400" />
                              </div>
                              <div className="space-y-1.5">
                                <div className="h-2.5 w-2/3 rounded-full bg-white shadow-xs" />
                                <div className="h-2.5 w-1/2 rounded-full bg-[#5865F2]/80 ml-auto" />
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Sun className="size-4 text-amber-500" />
                                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                                  Chế độ sáng (Light)
                                </span>
                              </div>
                              {!isDark && (
                                <span className="size-5 rounded-full bg-[#5865F2] text-white flex items-center justify-center">
                                  <Check className="size-3" />
                                </span>
                              )}
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setTheme(true)}
                            className={`group text-left p-4 rounded-2xl border-2 transition-all cursor-pointer ${isDark
                              ? "border-[#5865F2] bg-indigo-950/30"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                              }`}
                          >
                            <div className="h-24 rounded-xl bg-slate-900 border border-slate-800 p-3 mb-3 flex flex-col justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-rose-400" />
                                <span className="size-2 rounded-full bg-amber-400" />
                                <span className="size-2 rounded-full bg-emerald-400" />
                              </div>
                              <div className="space-y-1.5">
                                <div className="h-2.5 w-2/3 rounded-full bg-slate-800" />
                                <div className="h-2.5 w-1/2 rounded-full bg-[#5865F2] ml-auto" />
                              </div>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Moon className="size-4 text-indigo-400" />
                                <span className="font-semibold text-sm text-slate-900 dark:text-white">
                                  Chế độ tối (Dark)
                                </span>
                              </div>
                              {isDark && (
                                <span className="size-5 rounded-full bg-[#5865F2] text-white flex items-center justify-center">
                                  <Check className="size-3" />
                                </span>
                              )}
                            </div>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                {activeTab === "profile" && profileSection === "account" && (
                  <div className="space-y-4">
                    <ProfileCard user={user} />
                    <PersonalInfoForm userInfo={user} />
                  </div>
                )}

                {activeTab === "profile" && profileSection === "privacy" && (
                  <div className="space-y-4">
                    <PreferencesForm />
                    <PrivacySettings />
                  </div>
                )}
              </div>
            </ScrollArea>
          </>
        ) : (
          <div className="h-full flex items-center justify-center">Chọn một cuộc hội thoại để bắt đầu.</div>
        )}
      </div>
    </div>
  );
};

export default ChatWelcomeScreen;
