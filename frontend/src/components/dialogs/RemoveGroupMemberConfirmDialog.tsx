import type { Participant } from "@/types/chat";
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

interface RemoveGroupMemberConfirmDialogProps {
  target: Participant | null;
  busy: boolean;
  onTargetChange: (target: Participant | null) => void;
  onConfirm: (target: Participant) => void;
}

export function RemoveGroupMemberConfirmDialog({ target, busy, onTargetChange, onConfirm }: RemoveGroupMemberConfirmDialogProps) {
  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => { if (!open && !busy) onTargetChange(null); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xóa {target?.displayName} khỏi nhóm?</AlertDialogTitle>
          <AlertDialogDescription>Thành viên này sẽ không còn quyền truy cập nhóm. Lịch sử tin nhắn vẫn được giữ lại cho các thành viên còn lại.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Hủy</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={(event) => {
            event.preventDefault();
            if (target) onConfirm(target);
          }}>Xóa thành viên</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
