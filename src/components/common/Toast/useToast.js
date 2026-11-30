import { toast } from "react-toastify";


const toOptions = ({ duration, ...rest } = {}) => ({
  ...(duration !== undefined && { autoClose: duration }),
  ...rest,
});

const toastApi = {
  success: (message, options) => toast.success(message, toOptions(options)),
  error: (message, options) => toast.error(message, toOptions(options)),
  warning: (message, options) => toast.warning(message, toOptions(options)),
  info: (message, options) => toast.info(message, toOptions(options)),
  promise: (promise, messages, options) =>
    toast.promise(promise, messages, toOptions(options)),
  dismiss: (id) => toast.dismiss(id),
};

export default function useToast() {
  return toastApi;
}
