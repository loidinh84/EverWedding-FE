import { useState } from "react";
import { Modal, useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import feedbackApi from "../../services/feedbackApi";

const FEEDBACK_TYPES_BY_LANG = {
  vi: [
    "Góp ý tính năng mới",
    "Trải nghiệm giao diện",
    "Báo lỗi hệ thống",
    "Khác",
  ],
  en: [
    "Feature suggestion",
    "UI / UX experience",
    "Bug report",
    "Other",
  ],
};

export default function FeedbackModal({ isOpen, onClose }) {
  const { language, t } = useLanguage();
  const toast = useToast();
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const feedbackTypes =
    FEEDBACK_TYPES_BY_LANG[language] || FEEDBACK_TYPES_BY_LANG.vi;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!category || !message.trim()) {
      toast.error(
        t(
          "Vui lòng chọn loại góp ý và nhập nội dung",
          "Please select a category and enter your feedback"
        )
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await feedbackApi.submit({
        category,
        message: message.trim(),
      });
      toast.success(
        t(
          res?.message || "Cảm ơn bạn đã gửi góp ý!",
          "Thank you for your feedback!"
        )
      );
      setCategory("");
      setMessage("");
      onClose?.();
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t(
            "Không thể gửi góp ý lúc này",
            "Could not submit feedback right now"
          )
        ).message
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(
        "Chúng tôi rất mong nhận được góp ý từ bạn!",
        "We'd love to hear your feedback!"
      )}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1F1A17]">
            {t("Loại góp ý của bạn là gì?*", "What is your feedback about?*")}
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
          >
            <option value="">{t("Chọn một mục...", "Select a category...")}</option>
            {feedbackTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#1F1A17]">
            {t(
              "Bạn muốn nhắn gửi điều gì với chúng tôi?*",
              "What would you like to share with us?*"
            )}
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t(
              "Nhập nội dung góp ý của bạn...",
              "Enter your feedback..."
            )}
            className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder-[#A8A29E] outline-none focus:border-[#3B52DE]"
          />
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
          >
            {t("Huỷ", "Cancel")}
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2F43C2] disabled:opacity-60"
          >
            {isSubmitting
              ? t("Đang gửi...", "Sending...")
              : t("Gửi góp ý", "Submit Feedback")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
