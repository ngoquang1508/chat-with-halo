import type { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Friend } from "@/types/user";

export interface AddGroupMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableFriends: Friend[];
  selected: string[];
  setSelected: Dispatch<SetStateAction<string[]>>;
  busy: boolean;
  onAdd: () => void | Promise<void>;
}

export function AddGroupMembersDialog({
  open,
  onOpenChange,
  availableFriends,
  selected,
  setSelected,
  busy,
  onAdd,
}: AddGroupMembersDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Thêm bạn bè vào nhóm</DialogTitle></DialogHeader>
        <div className="max-h-64 overflow-y-auto space-y-2">
          {availableFriends.length === 0 && <p>Hiện chưa có bạn bè để thêm.</p>}
          {availableFriends.map((friend) => <label key={friend._id} className="flex items-center gap-2">
            <input 
              type="checkbox" 
              checked={selected.includes(friend._id)} 
              onChange={(event) => setSelected((current) => event.target.checked ? [...current, friend._id] : current.filter((id) => id !== friend._id))} 
            />
            {friend.displayName}
          </label>)}
        </div>
        <Button 
          disabled={busy || selected.length === 0} 
          onClick={onAdd} 
          variant={"default"}
        >
          Thêm thành viên
        </Button>
      </DialogContent>
    </Dialog>
  );
}
