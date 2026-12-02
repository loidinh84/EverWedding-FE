import { Suspense, lazy, useState } from "react";
import { Link, Route, Routes, useSearchParams } from "react-router-dom";
import { UserProfileModal } from "./components/common";
import { ROUTE_PATHS } from "./constants/roles";
import { useAuth } from "./hooks/useAuth";
import PublicOnlyRoute from "./routes/PublicOnlyRoute";

const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() =>
  import("./pages/auth/ForgotPasswordPage")
);
const UnauthorizedPage = lazy(() => import("./pages/errors/UnauthorizedPage"));
const NotFoundPage = lazy(() => import("./pages/errors/NotFoundPage"));

function PageLoader() {
  return (
    <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3 text-stone-500">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-stone-300 border-t-[#1F1A17]" />
        <span className="text-xs font-medium tracking-wide">Đang tải...</span>
      </div>
    </div>
  );
}

function HomePlaceholder() {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isProfileOpen, setIsProfileOpen] = useState(
    () => searchParams.get("profile") === "1"
  );

  const handleCloseProfile = () => {
    setIsProfileOpen(false);
    if (searchParams.has("profile")) {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F5] px-6 text-center text-[#231F1C]">
      <span className="rounded-full border border-[#EAE3DB] bg-white px-4 py-1.5 text-xs font-semibold tracking-wider text-[#5239D8] uppercase">
        EverWedding Platform
      </span>
      <h1 className="font-display mt-5 text-4xl font-medium tracking-tight sm:text-5xl">
        Ever<span className="italic text-[#C5A059]">Wedding</span> Frontend
      </h1>
      <p className="mt-3 max-w-md text-sm text-stone-500">
        {isAuthenticated
          ? `Xin chào ${user?.full_name || user?.email}. Bạn có thể mở hồ sơ cá nhân để xem thông tin hoặc đổi mật khẩu.`
          : "Dự án đã được khởi tạo thành công. Đăng nhập hoặc đăng ký để kiểm tra luồng xác thực."}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {isAuthenticated ? (
          <button
            type="button"
            onClick={() => setIsProfileOpen(true)}
            className="rounded-full bg-[#3B52DE] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2F43C2] cursor-pointer"
          >
            Hồ sơ cá nhân
          </button>
        ) : (
          <>
            <Link
              to={ROUTE_PATHS.LOGIN}
              className="rounded-full bg-[#3B52DE] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2F43C2]"
            >
              Đăng nhập
            </Link>
            <Link
              to={ROUTE_PATHS.REGISTER}
              className="rounded-full border border-[#EAE3DB] bg-white px-5 py-2.5 text-xs font-semibold text-[#231F1C] transition hover:border-[#3B52DE]"
            >
              Đăng ký
            </Link>
            <Link
              to={ROUTE_PATHS.FORGOT_PASSWORD}
              className="rounded-full border border-[#EAE3DB] bg-white px-5 py-2.5 text-xs font-semibold text-[#231F1C] transition hover:border-[#3B52DE]"
            >
              Quên mật khẩu
            </Link>
          </>
        )}
      </div>

      <UserProfileModal isOpen={isProfileOpen} onClose={handleCloseProfile} />
    </main>
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path={ROUTE_PATHS.HOME} element={<HomePlaceholder />} />
        <Route
          path={ROUTE_PATHS.UNAUTHORIZED}
          element={<UnauthorizedPage />}
        />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<PublicOnlyRoute />}>
          <Route path={ROUTE_PATHS.LOGIN} element={<LoginPage />} />
          <Route path={ROUTE_PATHS.REGISTER} element={<RegisterPage />} />
          <Route
            path={ROUTE_PATHS.FORGOT_PASSWORD}
            element={<ForgotPasswordPage />}
          />
          <Route
            path={ROUTE_PATHS.RESET_PASSWORD}
            element={<ForgotPasswordPage />}
          />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default App;
