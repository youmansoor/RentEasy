import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ICON_MAP = {
  success: { Icon: CheckCircle2, color: '#4ade80' },
  error: { Icon: AlertCircle, color: '#f87171' },
  info: { Icon: Info, color: '#7dd3fc' },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message, type = 'info', duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 6000),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((item) => {
          const { Icon, color } = ICON_MAP[item.type] || ICON_MAP.info;
          return (
            <div key={item.id} className={`toast-item toast-${item.type}`}>
              <Icon size={16} color={color} style={{ flexShrink: 0, marginTop: 1 }} />
              <span style={{ flex: 1, fontSize: '0.875rem', lineHeight: 1.5 }}>{item.message}</span>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 2,
                  cursor: 'pointer',
                  borderRadius: 4,
                  color: 'rgba(255,255,255,0.4)',
                  display: 'flex',
                  flexShrink: 0,
                }}
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
