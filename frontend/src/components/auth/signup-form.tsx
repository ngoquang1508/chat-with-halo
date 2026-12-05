
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, UserRound, Mail, LockKeyhole } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore } from "@/stores/useAuthStore";
import { FloatingInput } from "@/components/common/FloatingInput";

const signUpSchema = z.object({
  firstname: z.string().min(1, "Tên bắt buộc phải có"),
  lastname: z.string().min(1, "Họ bắt buộc phải có"),
  username: z.string().min(3, "Tên đăng nhập tối thiểu 3 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
});

type SignUpFormValues = z.infer<typeof signUpSchema>;

interface SignupFormProps extends React.HTMLAttributes<HTMLDivElement> {}

export const SignupForm: React.FC<SignupFormProps> = ({
  className,
  ...props
}) => {
  const navigate = useNavigate();
  const { signUp } = useAuthStore();

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstname: "",
      lastname: "",
      username: "",
      email: "",
      password: "",
    },
  });

  useEffect(() => {
    if (!isSubmitting) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 94) return prev;
        return Math.min(prev + Math.random() * 8, 94);
      });
    }, 200);

    return () => clearInterval(interval);
  }, [isSubmitting]);

  const onSubmit = async (data: SignUpFormValues) => {
    setIsSubmitting(true);
    setProgress(0);

    try {
      await Promise.all([
        signUp(
          data.username,
          data.password,
          data.email,
          data.firstname,
          data.lastname,
        ),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);

      setProgress(100);

      setTimeout(() => {
        navigate("/signin");
      }, 600);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={cn(
        "flex w-full justify-center",
        className,
      )}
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
        <CardContent className="p-6 sm:p-8">
          {/* Header */}
          <div className="mb-7 flex flex-col items-center text-center">

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Tạo tài khoản
            </h1>

            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Đăng ký để bắt đầu trò chuyện cùng bạn bè
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Họ và tên */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FloatingInput
                id="lastname"
                label="Họ"
                disabled={isSubmitting}
                error={errors.lastname?.message}
                {...register("lastname")}
              />

              <FloatingInput
                id="firstname"
                label="Tên"
                disabled={isSubmitting}
                error={errors.firstname?.message}
                {...register("firstname")}
              />
            </div>

            {/* Username */}
            <FloatingInput
              id="username"
              label="Tên đăng nhập"
              icon={<UserRound className="h-4 w-4" />}
              disabled={isSubmitting}
              error={errors.username?.message}
              {...register("username")}
            />

            {/* Email */}
            <FloatingInput
              id="email"
              label="Email"
              type="email"
              icon={<Mail className="h-4 w-4" />}
              disabled={isSubmitting}
              error={errors.email?.message}
              {...register("email")}
            />

            {/* Password */}
            <div className="relative">
              <FloatingInput
                id="password"
                label="Mật khẩu"
                type={showPassword ? "text" : "password"}
                icon={<LockKeyhole className="h-4 w-4" />}
                disabled={isSubmitting}
                error={errors.password?.message}
                className="pr-12"
                {...register("password")}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className={cn(
                  "absolute right-3 top-6 z-20",
                  "-translate-y-1/2",
                  "text-slate-400 transition-colors",
                  "hover:text-slate-600 dark:hover:text-slate-200",
                )}
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Progress */}
            {isSubmitting && (
              <div className="space-y-2">
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-200"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <p className="text-center text-xs text-slate-500">
                  Đang tạo tài khoản... {Math.round(progress)}%
                </p>
              </div>
            )}

            {/* Submit */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                "h-11 w-full rounded-xl",
                "bg-blue-600 text-sm font-semibold text-white",
                "shadow-md shadow-blue-600/20",
                "transition-all hover:bg-blue-700",
                "disabled:cursor-not-allowed disabled:opacity-60",
              )}
            >
              {isSubmitting ? "Đang đăng ký..." : "Tạo tài khoản"}
            </Button>
          </form>

          {/* Sign in link */}
          <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Đã có tài khoản?{" "}
            <Link
              to="/signin"
              className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Đăng nhập
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SignupForm;
