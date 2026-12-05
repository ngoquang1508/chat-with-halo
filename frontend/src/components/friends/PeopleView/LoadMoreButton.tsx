import React from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoadMoreButtonProps {
    remaining: number;
    onClick: () => void;
}

const LoadMoreButton: React.FC<LoadMoreButtonProps> = ({
    remaining,
    onClick,
}) => {
    if (remaining <= 0) return null;

    return (
        <div className="flex justify-center pt-1">
            <Button
                type="button"
                variant="outline"
                onClick={onClick}
                className="h-9 px-5 rounded-full border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
                <ChevronDown className="size-3.5 mr-1.5" />
                Hiển thị thêm ({remaining})
            </Button>
        </div>
    );
};

export default LoadMoreButton;