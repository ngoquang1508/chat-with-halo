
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

interface UnpinConfirmDialogProps {
  onConfirm: () => void;
  children: React.ReactNode;
}

export const UnpinConfirmDialog: React.FC<UnpinConfirmDialogProps> = ({
  onConfirm,
  children,
}) => {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Bạn có chắc chắn muốn bỏ ghim tin nhắn?
          </AlertDialogTitle>

          <AlertDialogDescription>
            Tin nhắn này sẽ không còn xuất hiện trong danh sách tin nhắn đã ghim.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="flex ">
          <AlertDialogCancel className="flex-1 rounded-xl hover:!bg-transparent hover:!text-current hover:!border-input">
            Hủy
          </AlertDialogCancel>

          <AlertDialogAction className="rounded-xl flex-1" onClick={onConfirm}>
            Đồng ý
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
