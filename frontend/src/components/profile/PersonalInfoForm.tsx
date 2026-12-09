import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { CircleUser, Loader2 } from "lucide-react";
import { toast } from "sonner";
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
import { userService } from "@/services/userService";
import { useAuthStore } from "@/stores/useAuthStore";
import type { User } from "@/types/user";

type Draft = { displayName: string; bio: string; phone: string };

const toDraft = (user: User | null): Draft => ({
  displayName: user?.displayName ?? "",
  bio: user?.bio ?? "",
  phone: user?.phone ?? "",
});

const PersonalInfoForm = ({ userInfo }: { userInfo: User | null }) => {
  const [draft, setDraft] = useState(() => toDraft(userInfo));
  const [baseline, setBaseline] = useState(() => toDraft(userInfo));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const dirty = (Object.keys(draft) as (keyof Draft)[]).some(
    (key) => draft[key] !== baseline[key]
  );

  // Đồng bộ các thay đổi hồ sơ bên ngoài khi không có bản nháp chưa lưu.
  // Không phụ thuộc avatar để việc tải ảnh không làm mất bản nháp.
  const displayName = userInfo?.displayName ?? "";
  const bio = userInfo?.bio ?? "";
  const phone = userInfo?.phone ?? "";
  useEffect(() => {
    if (!dirty && !loading) {
      const next = { displayName, bio, phone };
      setDraft(next);
      setBaseline(next);
    }
  }, [displayName, bio, phone, dirty, loading]);

  if (!userInfo) return null;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || !dirty) return;
    if (!draft.displayName.trim()) {
      setError("Tên hiển thị không được để trống.");
      return;
    }
    if (draft.bio.trim().length > 500) {
      setError("Giới thiệu không được vượt quá 500 ký tự.");
      return;
    }

    const phoneValue = draft.phone.trim();
    const digits = phoneValue.replace(/\D/g, "");
    if (phoneValue && (!/^\+?[\d ()-]+$/.test(phoneValue) || digits.length < 7 || digits.length > 15)) {
      setError("Số điện thoại phải có 7–15 chữ số, có thể bắt đầu bằng + và chứa dấu cách, ngoặc hoặc gạch nối.");
      return;
    }

    setError("");
    setLoading(true);
    const userId = userInfo._id;
    const avatarAtSubmit = userInfo.avatarUrl;
    try {
      const updated = await userService.updateProfile({
        displayName: draft.displayName.trim(),
        bio: draft.bio.trim() || null,
        phone: draft.phone.trim() || null,
      });
      const current = useAuthStore.getState().user;
      if (!current || current._id !== userId) return;
      // Giữ avatar mới nếu nó được cập nhật trong lúc yêu cầu đang chạy.
      const merged = {
        ...current,
        ...updated,
        avatarUrl: current.avatarUrl !== avatarAtSubmit ? current.avatarUrl : updated.avatarUrl,
      };
      useAuthStore.getState().setUser(merged);
      const saved = toDraft(merged);
      setDraft(saved);
      setBaseline(saved);
      toast.success("Cập nhật hồ sơ thành công!");
    } catch (err) {
      const message = axios.isAxiosError(err) && typeof err.response?.data?.message === "string"
        ? err.response.data.message
        : "Không thể cập nhật hồ sơ. Vui lòng thử lại!";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="glass-strong border-border/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleUser className="size-5 text-primary" />
          Thông tin cá nhân
        </CardTitle>
        <CardDescription>Cập nhật thông tin cá nhân và hồ sơ của bạn.</CardDescription>
      </CardHeader>

      <CardContent className="mt-6">
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {([
              { key: "displayName", label: "Tên hiển thị", value: draft.displayName },
              { key: "username", label: "Tên người dùng", value: userInfo.username },
              { key: "email", label: "Email", value: userInfo.email },
              { key: "phone", label: "Số điện thoại", value: draft.phone },
            ] as const).map(({ key, label, value }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key} className="text-sm font-medium text-foreground">{label}</Label>
                <Input
                  id={key}
                  type={key === "email" ? "email" : key === "phone" ? "tel" : "text"}
                  value={value}
                  disabled={loading || key === "username" || key === "email"}
                  onChange={(event) => {
                    if (key === "displayName" || key === "phone") {
                      setDraft((previous) => ({ ...previous, [key]: event.target.value }));
                      setError("");
                    }
                  }}
                  className="h-12 rounded-xl border border-white/60 backdrop-blur-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] text-sm text-slate-900 focus-visible:border-blue-400/70 transition-all duration-200 dark:border-white/15 dark:text-white disabled:pointer-events-auto disabled:cursor-not-allowed"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="bio" className="text-sm font-medium text-foreground">Giới thiệu</Label>
            <Textarea
              id="bio"
              rows={3}
              placeholder="Viết vài dòng giới thiệu về bản thân..."
              value={draft.bio}
              disabled={loading}
              onChange={(event) => {
                setDraft((previous) => ({ ...previous, bio: event.target.value }));
                setError("");
              }}
              className="resize-none rounded-xl border focus-visible:!ring-[1px] border-white/60 backdrop-blur-[2px] shadow-[inset_0_1px_0_rgba(255,255,255,0.5)] text-sm text-slate-900 focus-visible:border-blue-400/70 transition-all duration-200 dark:border-white/15 dark:text-white"
            />
            <p className="text-sm text-muted-foreground">{draft.bio.trim().length}/500 ký tự</p>
          </div>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end pt-2 border-t border-border/40">
            <Button
              type="submit"
              disabled={!dirty || loading}
              className="w-full md:w-auto rounded-xl px-6 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs transition-colors animation-all cursor-pointer"
            >
              {loading ? <Loader2 className="size-3 animate-spin" /> : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default function PersonalInfoFormForUser({ userInfo }: { userInfo: User | null }) {
  return <PersonalInfoForm key={userInfo?._id} userInfo={userInfo} />;
}
