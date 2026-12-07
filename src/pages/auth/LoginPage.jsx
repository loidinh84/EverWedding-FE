import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { LanguageSwitcher, useToast } from "../../components/common";
import { getSafeRedirectPath, ROUTE_PATHS } from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import AuthVisualShowcase from "./AuthVisualShowcase";

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fromLocation = location.state?.from;
  const rawRedirectReason = location.state?.reason;
  const redirectNotice =
    rawRedirectReason === "unauthenticated"
      ? t(
          "Vui lòng đăng nhập để tiếp tục truy cập.",
          "Please log in to continue."
        )
      : rawRedirectReason || "";

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      nextErrors.email = t("Vui lòng nhập email.", "Please enter your email.");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = t(
        "Email không đúng định dạng.",
        "Invalid email format."
      );
    }

    if (!password) {
      nextErrors.password = t(
        "Vui lòng nhập mật khẩu.",
        "Please enter your password."
      );
    }

    return nextErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      const result = await login({
        email: email.trim(),
        password,
      });
      toast.success(
        t(result.message || "Đăng nhập thành công!", "Signed in successfully!")
      );
      const target = getSafeRedirectPath(fromLocation, result.user.role);
      navigate(target, { replace: true });
    } catch (error) {
      const parsed = extractApiError(
        error,
        t(
          "Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.",
          "Sign in failed. Please check your credentials."
        )
      );
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setErrors(parsed.fieldErrors);
      }
      setServerError(parsed.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12 bg-white text-[#1F1A17]">
      {/* LEFT: Visual Showcase Collage */}
      <AuthVisualShowcase />

      {/* RIGHT: Sign In Form */}
      <div className="relative flex lg:col-span-5 flex-col items-center justify-center px-6 py-12 sm:px-10">
        <div className="absolute top-5 right-5">
          <LanguageSwitcher />
        </div>
        <div className="w-full max-w-[380px]">
          {/* Logo */}
          <div className="text-center">
            <Link
              to={ROUTE_PATHS.HOME}
              className="inline-block transition hover:opacity-80"
            >
              <span className="font-display text-4xl sm:text-5xl font-normal italic tracking-tight text-[#1F1A17]">
                .EverWedding
              </span>
            </Link>
          </div>

          {/* Heading & Subtitle */}
          <div className="mt-7 text-center">
            <h1 className="text-2xl font-bold tracking-tight text-[#1F1A17]">
              {t("Đăng nhập", "Sign In")}
            </h1>
            <p className="mt-2 text-xs text-stone-500">
              {t("Chưa có tài khoản?", "Don't have an account?")}{" "}
              <Link
                to={ROUTE_PATHS.REGISTER}
                className="underline decoration-dotted underline-offset-4 font-semibold text-stone-900 hover:text-[#3B52DE] transition"
              >
                {t("Đăng ký ngay", "Sign up")}
              </Link>
            </p>
          </div>

          {/* Server Error / Alert */}
          {(redirectNotice || serverError) && (
            <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {serverError || redirectNotice}
            </div>
          )}

          {/* Form Fields */}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("Địa chỉ email", "Email address")}
                className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-[#1F1A17] placeholder:text-stone-400 outline-none transition focus:border-[#3B52DE] focus:ring-1 focus:ring-[#3B52DE]"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
              )}
            </div>

            <div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("Mật khẩu", "Password")}
                  className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 pr-11 text-sm text-[#1F1A17] placeholder:text-stone-400 outline-none transition focus:border-[#3B52DE] focus:ring-1 focus:ring-[#3B52DE]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? t("Ẩn mật khẩu", "Hide password")
                      : t("Hiện mật khẩu", "Show password")
                  }
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-stone-400 hover:text-stone-600 cursor-pointer transition"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-full bg-[#3B52DE] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2F43C2] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {isSubmitting
                  ? t("Đang đăng nhập...", "Signing in...")
                  : t("Đăng nhập", "Sign In")}
              </button>
            </div>
          </form>

          {/* Reset Password Footer Link */}
          <div className="mt-6 text-center">
            <p className="text-xs text-stone-500">
              {t("Quên mật khẩu?", "Forgot password?")}{" "}
              <Link
                to={ROUTE_PATHS.FORGOT_PASSWORD}
                className="underline decoration-dotted underline-offset-4 font-medium text-stone-800 hover:text-[#3B52DE] cursor-pointer transition"
              >
                {t("Đặt lại mật khẩu", "Reset password")}
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
