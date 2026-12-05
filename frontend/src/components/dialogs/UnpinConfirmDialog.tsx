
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

        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-xl">
            Hủy
          </AlertDialogCancel>

          <AlertDialogAction
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 text-white hover:bg-rose-700"
          >
            Bỏ ghim
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
