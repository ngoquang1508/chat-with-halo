import { CircleUser } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import type { User } from "@/types/user";

type EditableField = {
  key: keyof Pick<User, "displayName" | "username" | "email" | "phone">;
  label: string;
  type?: string;
};

const PERSONAL_FIELDS: EditableField[] = [
  { key: "displayName", label: "Tên hiển thị" },
  { key: "username", label: "Tên người dùng" },
  { key: "email", label: "Email", type: "email" },
  { key: "phone", label: "Số điện thoại" },
];

type Props = {
  userInfo: User | null;
};

const PersonalInfoForm = ({ userInfo }: Props) => {
  if (!userInfo) return null;

  return (
    <Card className="glass-strong border-border/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleUser className="size-5 text-primary" />
          Thông tin cá nhân
        </CardTitle>
        <CardDescription>
          Cập nhật thông tin cá nhân và hồ sơ của bạn.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 mt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PERSONAL_FIELDS.map(({ key, label, type }) => (
            <div key={key} className="space-y-2">
              <Label htmlFor={key} className="text-sm font-medium text-foreground">
                {label}
              </Label>
              <Input
                id={key}
                type={type ?? "text"}
                value={userInfo[key] ?? ""}
                onChange={() => {}}
                className="h-10 rounded-xl bg-background/60 dark:bg-slate-900/50 border-border/50 focus-visible:ring-primary/30"
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="bio" className="text-sm font-medium text-foreground">
            Giới thiệu
          </Label>
          <Textarea
            id="bio"
            rows={3}
            placeholder="Viết vài dòng giới thiệu về bản thân..."
            value={userInfo.bio ?? ""}
            onChange={() => {}}
            className="rounded-xl bg-background/60 dark:bg-slate-900/50 border-border/50 focus-visible:ring-primary/30 resize-none"
          />
        </div>

        <div className="flex justify-end pt-2 border-t border-border/40">
          <Button
            type="button"
            className="w-full md:w-auto rounded-xl px-6 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs transition-colors cursor-pointer"
          >
            Lưu thay đổi
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default PersonalInfoForm;
