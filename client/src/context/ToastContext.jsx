import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const show = useCallback((message, type = 'success') => {
    const id = crypto.randomUUID?.() ?? String(Math.random());
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="fixed inset-x-4 bottom-4 z-50 space-y-2 sm:left-auto sm:w-96" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg">
            {toast.type === 'error'
              ? <XCircle className="size-4 shrink-0 text-red-400" />
              : <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />}
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
