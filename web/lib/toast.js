'use client';

import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(null);

let _nextId = 1;

/**
 * Provides `showToast(message, type)` to any client component in the tree.
 * type: 'success' | 'error'  — green glass vs red glass
 */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  // track timers so we can clear them on early dismiss
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id]);
    // mark as leaving so the exit animation plays
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, leaving: true } : t))
    );
    // remove from DOM after animation finishes (300 ms)
    timers.current[id] = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      delete timers.current[id];
    }, 320);
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = _nextId++;
      setToasts((prev) => [...prev, { id, message, type, leaving: false }]);
      // auto-dismiss after 3.5 s
      timers.current[id] = setTimeout(() => dismiss(id), 3500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

// ---------------------------------------------------------------------------
// Rendering — lives here so it's co-located with the context logic
// ---------------------------------------------------------------------------

function ToastStack({ toasts, onDismiss }) {
  if (toasts.length === 0) return null;
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      style={{
        position: 'fixed',
        top: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 10,
        pointerEvents: 'none',
      }}
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onDismiss }) {
  const isError = toast.type === 'error';

  // Green palette for success, red palette for error — both glass
  const bg   = isError ? 'rgba(163, 13, 51, 0.13)'  : 'rgba(15, 184, 138, 0.13)';
  const border = isError ? 'rgba(163, 13, 51, 0.30)' : 'rgba(15, 184, 138, 0.30)';
  const icon = isError ? '✕' : '✓';
  const iconBg = isError ? 'rgba(163, 13, 51, 0.18)' : 'rgba(15, 184, 138, 0.18)';
  const iconColor = isError ? '#a30d33' : '#0a9e78';
  const textColor = isError ? '#7a0828' : '#06654d';

  const animClass = toast.leaving ? 'toast-leave' : 'toast-enter';

  return (
    <div
      className={`toast-glass ${animClass}`}
      role="status"
      style={{
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        minWidth: 260,
        maxWidth: 360,
        padding: '11px 14px',
        borderRadius: 12,
        background: bg,
        border: `1px solid ${border}`,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        boxShadow: isError
          ? '0 8px 32px rgba(163,13,51,0.18)'
          : '0 8px 32px rgba(15,184,138,0.18)',
        cursor: 'pointer',
      }}
      onClick={() => onDismiss(toast.id)}
    >
      {/* icon badge */}
      <div style={{
        width: 22, height: 22, flexShrink: 0,
        borderRadius: '50%',
        background: iconBg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 11, fontWeight: 700,
        color: iconColor,
        marginTop: 1,
      }}>
        {icon}
      </div>
      {/* message */}
      <div style={{ flex: 1, fontSize: 13, lineHeight: 1.45, color: textColor, fontWeight: 500 }}>
        {toast.message}
      </div>
      {/* close × */}
      <button
        onClick={(e) => { e.stopPropagation(); onDismiss(toast.id); }}
        aria-label="Dismiss"
        style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 14, lineHeight: 1,
          color: textColor, opacity: 0.5,
          padding: '0 0 0 4px', marginTop: 1,
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </div>
  );
}
