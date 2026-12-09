import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface HideConvoConfirmDialogProps {
  open: boolean;
  isGroup: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function HideConvoConfirmDialog({ open, isGroup, onOpenChange, onConfirm }: HideConvoConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isGroup ? "Ẩn nhóm?" : "Ẩn cuộc trò chuyện?"}</AlertDialogTitle>
          <AlertDialogDescription>
            {isGroup
              ? "Nhóm sẽ được ẩn khỏi danh sách cuộc trò chuyện của bạn. Bạn vẫn là thành viên của nhóm."
              : "Cuộc trò chuyện sẽ được ẩn khỏi danh sách của bạn."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Hủy</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{isGroup ? "Ẩn nhóm" : "Ẩn cuộc trò chuyện"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
