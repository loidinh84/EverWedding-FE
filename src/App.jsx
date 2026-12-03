import { Suspense, lazy } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { getDefaultRouteByRole, ROUTE_PATHS } from "./constants/roles";
import { useAuth } from "./hooks/useAuth";
import PublicOnlyRoute from "./routes/PublicOnlyRoute";

const Landing = lazy(() => import("./pages/landing/Landing"));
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

function HomeRoute() {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  return (
    <Landing
      onOpenDashboard={() =>
        navigate(
          isAuthenticated ? getDefaultRouteByRole(user?.role) : ROUTE_PATHS.LOGIN
        )
      }
    />
  );
}

function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path={ROUTE_PATHS.HOME} element={<HomeRoute />} />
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
