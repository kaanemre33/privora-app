import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Flame, Heart, Coins, Gift, Zap } from 'lucide-react';
import { AppNotification, NOTIF_EVENT } from '@/lib/engagement';

interface Props {
  onNavigate: (tab: string) => void;
}

const TYPE_CONFIG = {
  message: { icon: MessageCircle, color: '#e91e8c', bg: 'rgba(233,30,140,0.12)', border: 'rgba(233,30,140,0.25)' },
  content: { icon: Flame,         color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.25)' },
  like:    { icon: Heart,         color: '#e91e8c', bg: 'rgba(233,30,140,0.12)', border: 'rgba(233,30,140,0.25)' },
  match:   { icon: Heart,         color: '#ec4899', bg: 'rgba(236,72,153,0.12)', border: 'rgba(236,72,153,0.25)' },
  coin:    { icon: Zap,           color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.25)' },
  bonus:   { icon: Gift,          color: '#22c55e', bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.25)' },
} as const;

const MAX_VISIBLE = 3;
const AUTO_DISMISS_MS = 5000;

interface ToastItem extends AppNotification {
  exiting?: boolean;
}

export function NotificationToast({ onNavigate }: Props) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleTap = useCallback((toast: ToastItem) => {
    if (toast.action) onNavigate(toast.action);
    dismiss(toast.id);
  }, [onNavigate, dismiss]);

  useEffect(() => {
    const handler = (e: Event) => {
      const notif = (e as CustomEvent<AppNotification>).detail;
      setToasts(prev => {
        const next = [notif, ...prev].slice(0, MAX_VISIBLE);
        return next;
      });

      // Auto-dismiss after delay
      setTimeout(() => dismiss(notif.id), AUTO_DISMISS_MS);
    };

    window.addEventListener(NOTIF_EVENT, handler);
    return () => window.removeEventListener(NOTIF_EVENT, handler);
  }, [dismiss]);

  return (
    <div style={{
      position: 'fixed', top: 12, left: '50%', transform: 'translateX(-50%)',
      width: 'min(94vw, 420px)',
      zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8,
      pointerEvents: 'none',
    }}>
      <AnimatePresence mode="popLayout">
        {toasts.map((toast, stackI) => {
          const cfg = TYPE_CONFIG[toast.type] || TYPE_CONFIG.message;
          const Icon = cfg.icon;

          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ y: -80, opacity: 0, scale: 0.88 }}
              animate={{ y: 0, opacity: 1 - stackI * 0.08, scale: 1 - stackI * 0.025 }}
              exit={{ y: -80, opacity: 0, scale: 0.88, transition: { duration: 0.22 } }}
              transition={{ type: 'spring', stiffness: 380, damping: 28 }}
              onClick={() => handleTap(toast)}
              style={{
                pointerEvents: 'auto', cursor: 'pointer',
                background: 'rgba(14,8,24,0.92)',
                backdropFilter: 'blur(20px)',
                border: `1px solid ${cfg.border}`,
                borderRadius: 18,
                padding: '12px 14px',
                display: 'flex', alignItems: 'center', gap: 12,
                boxShadow: `0 8px 32px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04), inset 0 1px 0 rgba(255,255,255,0.06)`,
                position: 'relative', overflow: 'hidden',
              }}
            >
              {/* Subtle left accent line */}
              <div style={{
                position: 'absolute', left: 0, top: 0, bottom: 0, width: 3,
                background: `linear-gradient(to bottom, ${cfg.color}, transparent)`,
                borderRadius: '3px 0 0 3px',
              }} />

              {/* Avatar or icon */}
              {toast.avatar ? (
                <div style={{
                  width: 42, height: 42, borderRadius: '50%',
                  overflow: 'hidden', flexShrink: 0,
                  border: `2px solid ${cfg.color}55`,
                  boxShadow: `0 0 12px ${cfg.color}44`,
                }}>
                  <img src={toast.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              ) : (
                <div style={{
                  width: 42, height: 42, borderRadius: 14, flexShrink: 0,
                  background: cfg.bg, border: `1.5px solid ${cfg.border}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Icon size={20} color={cfg.color} />
                </div>
              )}

              {/* Text */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{
                  fontWeight: 800, fontSize: '0.85rem', color: '#fff',
                  margin: 0, lineHeight: 1.3,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {toast.title}
                </p>
                <p style={{
                  fontSize: '0.73rem', color: 'rgba(255,255,255,0.5)',
                  margin: '2px 0 0', lineHeight: 1.3,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                }}>
                  {toast.body}
                </p>
              </div>

              {/* Dismiss */}
              <button
                onClick={e => { e.stopPropagation(); dismiss(toast.id); }}
                style={{
                  background: 'rgba(255,255,255,0.07)', border: 'none',
                  borderRadius: 8, padding: '4px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <X size={13} color="rgba(255,255,255,0.4)" />
              </button>

              {/* Progress bar */}
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_DISMISS_MS / 1000, ease: 'linear' }}
                style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0, height: 2,
                  background: `linear-gradient(90deg, ${cfg.color}, transparent)`,
                  transformOrigin: 'left',
                }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
