
import React, { useState, useRef, useEffect } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useChatStore } from "@/stores/useChatStore";
import type { Conversation } from "@/types/chat";
import {
  Paperclip,
  Mic,
  SendHorizontal,
  X,
} from "lucide-react";
import EmojiPicker from "./EmojiPicker";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

interface FloatingMessageInputProps {
  selectedConvo: Conversation;
  onSendCustom?: (text: string) => void;
  externalText?: string;
  onClearExternalText?: () => void;
}

export const FloatingMessageInput: React.FC<FloatingMessageInputProps> = ({
  selectedConvo,
  externalText,
  onClearExternalText,
}) => {
  const { user } = useAuthStore();

  const {
    sendDirectMessage,
    sendGroupMessage,
    replyingTo,
    setReplyingTo,
  } = useChatStore();

  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Tự động điều chỉnh chiều cao Textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const minHeight = 36;
    const maxHeight = 120;

    textarea.style.height = "auto";

    const nextHeight = Math.min(
      Math.max(textarea.scrollHeight, minHeight),
      maxHeight,
    );

    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY =
      textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [text]);

  // Nhận nội dung phản hồi nhanh từ bên ngoài
  useEffect(() => {
    if (externalText) {
      setText(externalText);
      onClearExternalText?.();
    }
  }, [externalText, onClearExternalText]);

  // Tự động focus khi bắt đầu trả lời
  useEffect(() => {
    if (!replyingTo || !textareaRef.current) return;

    const textarea = textareaRef.current;

    textarea.focus();

    // Đưa con trỏ về cuối nội dung
    const end = textarea.value.length;
    textarea.setSelectionRange(end, end);
  }, [replyingTo]);

  if (!user) return null;

  // Gửi tin nhắn
  const handleSend = async () => {
    const message = text.trim();

    if (!message || isSending) return;

    // Xác định người nhận trước khi xóa nội dung
    let receiverId: string | undefined;

    if (selectedConvo.type === "direct") {
      const otherUser = selectedConvo.participants.find(
        (participant) => participant._id !== user._id,
      );

      if (!otherUser) {
        toast.error("Không tìm thấy người nhận!");
        return;
      }

      receiverId = otherUser._id;
    }

    // Lưu ID tin nhắn đang được trả lời
    const replyId = replyingTo?._id ?? null;

    setIsSending(true);
    setText("");

    try {
      if (selectedConvo.type === "direct") {
        await sendDirectMessage(
          receiverId!,
          message,
          undefined,
          replyId,
        );
      } else {
        await sendGroupMessage(
          selectedConvo._id,
          message,
          undefined,
          replyId,
        );
      }

      // Chỉ xóa reply nếu người dùng chưa chọn một tin nhắn khác
      const currentReplyId =
        useChatStore.getState().replyingTo?._id ?? null;

      if (currentReplyId === replyId) {
        setReplyingTo(null);
      }
    } catch (error) {
      console.error("Lỗi khi gửi tin nhắn:", error);

      toast.error("Không thể gửi tin nhắn. Vui lòng thử lại!");

      // Khôi phục nội dung nếu người dùng chưa nhập tin mới
      setText((currentText) =>
        currentText ? currentText : message,
      );
    } finally {
      setIsSending(false);
    }
  };

  // Enter để gửi, Shift + Enter để xuống dòng
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (e.key !== "Enter" || e.shiftKey) return;

    e.preventDefault();
    handleSend();
  };

  // Xử lý file đính kèm
  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];

    if (!file) return;

    toast.info(`Đang tải tệp: ${file.name}`);

    // Reset input để có thể chọn lại cùng một file
    e.target.value = "";
  };

  // Class chung cho các icon bên ngoài Textarea
  const iconButtonClass =
    "flex size-9 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors duration-200 hover:bg-slate-100 hover:text-[#5865F2] dark:hover:bg-slate-700/60";

  return (
    <div className="flex w-full flex-col bg-transparent px-4 pb-2 select-none">
      <div className="flex items-end gap-1.5 sm:gap-2">
        {/* Attachment */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Đính kèm tệp tin / hình ảnh"
          className={iconButtonClass}
        >
          <Paperclip className="size-[18px]" />
        </button>

        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Micro */}
        <button
          type="button"
          onClick={() =>
            toast.info("Tính năng tin nhắn thoại sắp ra mắt!")
          }
          title="Ghi âm tin nhắn thoại"
          className={iconButtonClass}
        >
          <Mic className="size-[18px]" />
        </button>

        {/* Textarea + Reply Preview */}
        <div className="relative min-w-0 flex-1 rounded-2xl border border-slate-200/80 bg-white transition-all focus-within:border-[#5865F2] focus-within:ring-2 focus-within:ring-[#5865F2]/20 dark:border-slate-700/80 dark:bg-slate-800">
          {/* Reply Preview */}
          {replyingTo && (
            <div className="mx-2 mt-2 flex items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/80 px-2.5 py-2 dark:border-indigo-900/50 dark:bg-indigo-950/40">
              <div className="w-0.5 shrink-0 self-stretch rounded-full bg-[#5865F2]" />

              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[11px] font-semibold text-[#5865F2]">
                  Đang trả lời
                </span>

                <span className="truncate text-xs text-slate-600 dark:text-slate-300">
                  {replyingTo.isRecalled
                    ? "Tin nhắn đã thu hồi"
                    : replyingTo.content}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                title="Hủy trả lời"
                className="flex size-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700/60 dark:hover:text-slate-200"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* Textarea */}
          <div className="relative">
            <Textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="Nhập tin nhắn của bạn..."
              className="h-9 min-h-9 max-h-[120px] w-full resize-none overflow-y-hidden rounded-2xl border-0 bg-transparent py-2 pl-3 pr-11 text-xs leading-5 text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:ring-0 focus-visible:ring-offset-0 md:text-sm dark:text-white beautiful-scrollbar"
            />

            {/* Emoji */}
            <div className="absolute right-2 bottom-1 flex size-7 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#5865F2] dark:hover:bg-slate-700/60">
              <EmojiPicker
                onChange={(emoji: string) =>
                  setText((prev) => prev + emoji)
                }
              />
            </div>
          </div>
        </div>

        {/* Send */}
        <button
          type="button"
          onClick={handleSend}
          disabled={!text.trim() || isSending}
          title="Gửi tin nhắn"
          className={`flex size-9 shrink-0 items-center justify-center rounded-full transition-all duration-200 ${
            text.trim() && !isSending
              ? "text-slate-400 hover:scale-105 hover:bg-[#5865F2] hover:text-white hover:shadow-md hover:shadow-indigo-500/30 active:scale-95"
              : "cursor-not-allowed text-slate-400 opacity-50"
          }`}
        >
          <SendHorizontal className="size-[18px]" />
        </button>
      </div>
    </div>
  );
};
