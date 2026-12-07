import React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface LeaveGroupConfirmDialogProps {
  onConfirm: () => void;
  children: React.ReactNode;
}

export const LeaveGroupConfirmDialog: React.FC<
  LeaveGroupConfirmDialogProps
> = ({ onConfirm, children }) => {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Bạn có chắc chắn muốn rời khỏi nhóm?
          </AlertDialogTitle>

          <AlertDialogDescription>
            Sau khi rời nhóm, bạn sẽ không thể tiếp tục nhận tin nhắn mới từ
            cuộc trò chuyện này.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex ">
            <AlertDialogCancel className="flex-1 rounded-xl hover:!bg-transparent hover:!text-current hover:!border-input">
            Hủy
            </AlertDialogCancel>

            <AlertDialogAction className="rounded-xl flex-1" onClick={onConfirm}>
            Rời nhóm
            </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};