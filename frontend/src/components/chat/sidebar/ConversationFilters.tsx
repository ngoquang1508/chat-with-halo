
import React from "react";

export type FilterType = "all" | "direct" | "group" | "unread";

interface ConversationFiltersProps {
  currentFilter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

export const ConversationFilters: React.FC<ConversationFiltersProps> = ({
  currentFilter,
  onFilterChange,
}) => {
  const filters: { key: FilterType; label: string }[] = [
    { key: "all", label: "Tất cả" },
    { key: "direct", label: "Cá nhân" },
    { key: "group", label: "Nhóm" },
    { key: "unread", label: "Chưa đọc" },
  ];

  const getFilterClassName = (filter: FilterType) => `
    relative isolate overflow-hidden
    inline-flex items-center justify-center
    px-3.5 py-2 rounded-full
    text-xs font-semibold whitespace-nowrap
    backdrop-blur-xl backdrop-saturate-150
    border shadow-sm
    transition-all duration-300 ease-out
    active:scale-95 cursor-pointer
    ${
      currentFilter === filter
        ? "bg-[#5865F2]/85 text-white border-white/40 shadow-[0_2px_12px_rgba(88,101,242,0.25)]"
        : "bg-white/35 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 border-white/50 dark:border-white/10 hover:bg-white/55 dark:hover:bg-white/10"
    }
  `;

  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-2">
      {filters.map((filter) => (
        <button
          key={filter.key}
          type="button"
          onClick={() => onFilterChange(filter.key)}
          aria-pressed={currentFilter === filter.key}
          className={getFilterClassName(filter.key)}
        >
          <span className="relative z-10">{filter.label}</span>
        </button>
      ))}
    </div>
  );
};
