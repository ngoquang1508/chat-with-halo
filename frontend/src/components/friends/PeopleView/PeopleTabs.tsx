
import React from "react";

export type PeopleTab = "online" | "all" | "requests";

interface PeopleTabsProps {
    activeTab: PeopleTab;
    setActiveTab: (tab: PeopleTab) => void;
    onlineCount: number;
    pendingCount: number;
}

const PeopleTabs: React.FC<PeopleTabsProps> = ({
    activeTab,
    setActiveTab,
    onlineCount,
    pendingCount,
}) => {
    const getTabClassName = (tab: PeopleTab) => `
        relative isolate overflow-hidden
        inline-flex items-center gap-1.5
        px-3.5 py-2 rounded-full
        text-xs font-semibold whitespace-nowrap
        backdrop-blur-xl backdrop-saturate-150
        border shadow-sm
        transition-all duration-300 ease-out
        active:scale-95 cursor-pointer
        ${activeTab === tab
            ? "bg-[#5865F2]/85 text-white border-white/40 shadow-[0_2px_12px_rgba(88,101,242,0.25)]"
            : "bg-white/35 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border-white/50 dark:border-white/10 hover:bg-white/55 dark:hover:bg-white/10"
        }
  `;
    return (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {/* Tab 1: Đang hoạt động */}
            <button
                type="button"
                onClick={() => setActiveTab("online")}
                className={getTabClassName("online")}
            >
                <span className="relative z-10 flex size-2.5">
                    <span className="absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500 ring-1 ring-white/40" />
                </span>

                <span className="relative z-10">
                    {onlineCount > 0 ? `${onlineCount} đang` : "Đang"} hoạt động
                </span>
            </button>

            {/* Tab 2: Tất cả */}
            <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={getTabClassName("all")}
            >
                <span className="relative z-10">Tất cả</span>
            </button>

            {/* Tab 3: Lời mời kết bạn */}
            <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={getTabClassName("requests")}
            >
                <span className="relative z-10">Lời mời kết bạn</span>

                {pendingCount > 0 && (
                    <span className="relative z-10 opacity-80">
                        ({pendingCount})
                    </span>
                )}
            </button>
        </div>
    );
};

export default PeopleTabs;
