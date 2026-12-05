
import React from "react";
import PeopleTabs, { type PeopleTab } from "./PeopleTabs";

interface PeopleHeaderProps {
    activeTab: PeopleTab;
    setActiveTab: (tab: PeopleTab) => void;
    onlineCount: number;
    pendingCount: number;
    headerRef?: React.Ref<HTMLElement>;
}

const PeopleHeader: React.FC<PeopleHeaderProps> = ({
    activeTab,
    setActiveTab,
    onlineCount,
    pendingCount,
    headerRef,
}) => {
    return (
        <header
            ref={headerRef}
            className="absolute top-0 inset-x-0 z-20
        bg-white/35 dark:bg-slate-900/40
        backdrop-blur-xs
        backdrop-saturate-150
        rounded-b-sm
        transition-colors duration-300
      "
        >
            <div className="max-w-5xl mx-auto px-4 md:px-6 pt-4 pb-3 space-y-3">
                <div className="min-w-0">
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                        Mọi người
                    </h2>
                </div>

                <PeopleTabs
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    onlineCount={onlineCount}
                    pendingCount={pendingCount}
                />
            </div>
        </header>
    );
};

export default PeopleHeader;
