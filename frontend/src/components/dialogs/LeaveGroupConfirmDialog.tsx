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

        <AlertDialogFooter>
            <AlertDialogCancel>
            Hủy
            </AlertDialogCancel>

            <AlertDialogAction onClick={onConfirm}>
            Rời nhóm
            </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};