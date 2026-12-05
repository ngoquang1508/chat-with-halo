
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";
import { toast } from "sonner";
import {
  Eye,
  EyeOff,
  UserRound,
  LockKeyhole,
  Loader2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore } from "@/stores/useAuthStore";
import { FloatingInput } from "@/components/common/FloatingInput";

const signInSchema = z.object({
  username: z
    .string()
    .min(1, "Tên đăng nhập không được để trống")
    .min(3, "Tên đăng nhập phải có ít nhất 3 ký tự"),

  password: z
    .string()
    .min(1, "Mật khẩu không được để trống")
    .min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

type SignInFormValues = z.infer<typeof signInSchema>;

export function SigninForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const { signIn } = useAuthStore();
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInFormValues>({
    resolver: zodResolver(signInSchema),
  });

  const onSubmit = async (data: SignInFormValues) => {
    try {
      await signIn(data.username, data.password);
      navigate("/");
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        const statusCode = error.response?.status;
        const message = error.response?.data?.message;

        if (statusCode === 401) {
          toast.error(message || "Tên đăng nhập hoặc mật khẩu không chính xác");
          return;
        }

        toast.error(message || "Đăng nhập không thành công");
      } else {
        toast.error("Đã xảy ra lỗi, vui lòng thử lại");
      }
    }
  };

  return (
    <div
      className={cn("flex w-full justify-center", className)}
      {...props}
    >
      <Card
        className={cn(
          "mx-auto w-full max-w-md overflow-hidden rounded-sm",
          "border border-white/70",
          "bg-white/60 backdrop-blur-[1px]",
          "shadow-[0_8px_40px_rgba(15,23,42,0.10)]",
          "ring-1 ring-white/40",
          "dark:border-white/10",
          "dark:bg-slate-900/60",
          "dark:shadow-[0_8px_40px_rgba(0,0,0,0.3)]",
          "dark:ring-white/5",
        )}
      >
        <CardContent className="px-6 py-4">
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5 sm:space-y-6"
          >
            {/* Header */}
            <div className="flex flex-col items-center gap-3 text-center sm:gap-4">
              <div className="space-y-1">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                  Chào mừng trở lại!
                </h1>

                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Đăng nhập để tiếp tục trò chuyện
                </p>
              </div>
            </div>

            {/* Username */}
            <FloatingInput
              id="username"
              label="Tên đăng nhập"
              type="text"
              autoComplete="username"
              icon={<UserRound className="h-4 w-4" />}
              error={errors.username?.message}
              disabled={isSubmitting}
              {...register("username")}
            />

            {/* Password */}
            <div className="relative">
              <FloatingInput
                id="password"
                label="Mật khẩu"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                icon={<LockKeyhole className="h-4 w-4" />}
                error={errors.password?.message}
                disabled={isSubmitting}
                className="pr-11"
                {...register("password")}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
                className={cn(
                  "absolute right-2 top-6 flex h-8 w-8 -translate-y-1/2",
                  "items-center justify-center rounded-lg",
                  "text-slate-400 transition-colors",
                  "hover:bg-slate-200/70 hover:text-slate-700",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  "dark:hover:bg-slate-700 dark:hover:text-slate-200",
                )}
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Submit */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "h-11 w-full rounded-xl",
                "bg-blue-600 text-sm font-semibold text-white",
                "shadow-sm transition-colors hover:bg-blue-700",
                "disabled:cursor-not-allowed disabled:opacity-60",
                "sm:h-12 sm:text-base",
              )}
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                "Đăng nhập"
              )}
            </Button>

            {/* Register */}
            <p className="text-center text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              Chưa có tài khoản?{" "}
              <Link
                to="/signup"
                className="font-semibold text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 hover:underline"
              >
                Đăng ký ngay
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
