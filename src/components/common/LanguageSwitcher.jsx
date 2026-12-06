import { Globe } from "lucide-react";
import { useLanguage } from "../../hooks/useLanguage";

export default function LanguageSwitcher({
  variant = "light",
  className = "",
}) {
  const { language, toggleLanguage, t } = useLanguage();

  const styles =
    variant === "dark"
      ? "border-white/20 bg-white/10 text-white hover:bg-white/20"
      : "border-stone-200 bg-white text-[#231F1C] hover:bg-stone-50";

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      title={t(
        "Chuyển sang tiếng Anh (English)",
        "Switch to Vietnamese (Tiếng Việt)"
      )}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${styles} ${className}`}
    >
      <Globe size={13} className="shrink-0" />
      <span>{language === "en" ? "EN" : "VI"}</span>
    </button>
  );
}
