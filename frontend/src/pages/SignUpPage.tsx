import { SignupForm } from "@/components/auth/signup-form";
import authBackground from "@/assets/images/backgrounds/auth-background.webp";

const SignUpPage = () => {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-black">

      {/* Background image */}
      <div
        className="absolute inset-0 z-0 bg-cover bg-[position:85%_center] bg-no-repeat md:bg-center"
        style={{
          backgroundImage: `url(${authBackground})`,
        }}
      />

      {/* Overlay tối */}
      <div className="absolute inset-0 z-0 bg-black/40" />

      {/* Ánh sáng mờ */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.08),transparent_70%)]" />

      {/* Signup Form */}
      <div className="relative z-10 w-full max-w-[95vw] p-4 md:max-w-4xl">
        <SignupForm />
      </div>

    </div>
  );
};

export default SignUpPage;