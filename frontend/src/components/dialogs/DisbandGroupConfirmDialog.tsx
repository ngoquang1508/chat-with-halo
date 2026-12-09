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

interface DisbandGroupConfirmDialogProps {
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function DisbandGroupConfirmDialog({ open, busy, onOpenChange, onConfirm }: DisbandGroupConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(nextOpen) => { if (!busy) onOpenChange(nextOpen); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Giải tán nhóm?</AlertDialogTitle>
          <AlertDialogDescription>Nhóm và toàn bộ tin nhắn sẽ bị xóa vĩnh viễn đối với tất cả thành viên. Hành động này không thể hoàn tác.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Hủy</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={(event) => {
            event.preventDefault();
            onConfirm();
          }}>Giải tán nhóm</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
