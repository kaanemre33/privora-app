import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Coins, Gift, CheckCircle2 } from 'lucide-react';
import { getBalance, spendCoins } from '@/lib/coins';

interface TipModalProps {
  creatorName: string;
  creatorAvatar: string;
  username: string;
  onClose: () => void;
}

const PRESETS = [
  { amount: 10,   label: 'Küçük',    emoji: '🌸' },
  { amount: 50,   label: 'Tatlı',    emoji: '💋' },
  { amount: 100,  label: 'Sıcak',    emoji: '🔥' },
  { amount: 500,  label: 'Premium',  emoji: '💎' },
  { amount: 1000, label: 'Kraliyet', emoji: '👑' },
];

export function TipModal({ creatorName, creatorAvatar, username, onClose }: TipModalProps) {
  const [selected, setSelected] = useState<number | null>(50);
  const [custom, setCustom] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const balance = getBalance(username);
  const amount = useCustom ? (parseInt(custom, 10) || 0) : (selected ?? 0);

  const handleSend = async () => {
    if (amount <= 0) { setError('Geçerli bir miktar gir'); return; }
    if (amount > balance) { setError('Yetersiz jeton bakiyesi'); return; }
    setError('');
    setSending(true);
    await new Promise(r => setTimeout(r, 900));
    spendCoins(username, amount, `${creatorName}'a bahşiş 🎁`);
    setSending(false);
    setSuccess(true);
    setTimeout(() => { onClose(); }, 2000);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 999,
        background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <motion.div
        onClick={e => e.stopPropagation()}
        initial={{ y: 120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 120, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 30 }}
        style={{
          width: '100%', maxWidth: 480,
          background: 'linear-gradient(180deg, hsl(252 30% 8%) 0%, hsl(240 20% 5%) 100%)',
          borderRadius: '24px 24px 0 0',
          border: '1px solid rgba(255,255,255,0.08)',
          borderBottom: 'none',
          padding: '0 0 40px',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '20px 20px 0',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          marginBottom: 20,
          paddingBottom: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 42, height: 42, borderRadius: '50%', overflow: 'hidden',
              border: '2px solid rgba(233,30,140,0.5)',
            }}>
              <img src={creatorAvatar} alt={creatorName}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${creatorName}/80/80`; }}
              />
            </div>
            <div>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.72rem', margin: '0 0 1px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Bahşiş Gönder</p>
              <p style={{ color: '#fff', fontWeight: 800, fontSize: '1rem', margin: 0 }}>{creatorName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', color: 'rgba(255,255,255,0.5)',
            }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Success State */}
        <AnimatePresence>
          {success && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              style={{
                padding: '30px 20px 10px',
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
              }}
            >
              <motion.div
                animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                transition={{ duration: 0.6 }}
                style={{ fontSize: '3rem' }}
              >
                🎁
              </motion.div>
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontWeight: 900, fontSize: '1.2rem', color: '#fff', margin: '0 0 6px' }}>
                  Bahşiş Gönderildi!
                </p>
                <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.85rem', margin: 0 }}>
                  <strong style={{ color: '#e91e8c' }}>{amount} jeton</strong> başarıyla {creatorName}'a gönderildi ✨
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!success && (
          <div style={{ padding: '0 20px' }}>
            {/* Balance */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 18,
            }}>
              <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.8rem' }}>Bakiyen</span>
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(233,30,140,0.1)', border: '1px solid rgba(233,30,140,0.25)',
                borderRadius: 20, padding: '4px 12px',
              }}>
                <span style={{ fontSize: '0.85rem' }}>🪙</span>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: '#e91e8c' }}>{balance.toLocaleString()}</span>
                <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem' }}>jeton</span>
              </div>
            </div>

            {/* Preset Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 16 }}>
              {PRESETS.map(p => (
                <motion.button
                  key={p.amount}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => { setSelected(p.amount); setUseCustom(false); setError(''); }}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    gap: 4, padding: '10px 4px', borderRadius: 14,
                    border: !useCustom && selected === p.amount
                      ? '2px solid #e91e8c'
                      : '1.5px solid rgba(255,255,255,0.08)',
                    background: !useCustom && selected === p.amount
                      ? 'rgba(233,30,140,0.12)'
                      : 'rgba(255,255,255,0.04)',
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  <span style={{ fontSize: '1.3rem' }}>{p.emoji}</span>
                  <span style={{ fontWeight: 800, fontSize: '0.8rem', color: '#fff' }}>{p.amount}</span>
                  <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>{p.label}</span>
                </motion.button>
              ))}
            </div>

            {/* Custom Amount */}
            <div style={{ marginBottom: 16 }}>
              <button
                onClick={() => { setUseCustom(true); setSelected(null); setError(''); }}
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: 14,
                  border: useCustom ? '2px solid rgba(155,39,175,0.7)' : '1.5px solid rgba(255,255,255,0.08)',
                  background: useCustom ? 'rgba(155,39,175,0.1)' : 'rgba(255,255,255,0.04)',
                  color: 'rgba(255,255,255,0.6)', cursor: 'pointer',
                  textAlign: 'left', fontSize: '0.82rem', fontWeight: 600, marginBottom: 8,
                }}
              >
                ✏️ Özel miktar gir
              </button>
              {useCustom && (
                <motion.input
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  type="number"
                  min="1"
                  placeholder="Kaç jeton göndermek istiyorsun?"
                  value={custom}
                  onChange={e => { setCustom(e.target.value); setError(''); }}
                  style={{
                    width: '100%', background: 'rgba(255,255,255,0.06)',
                    border: '1.5px solid rgba(155,39,175,0.5)', borderRadius: 12,
                    padding: '12px 16px', color: '#fff', fontSize: '1rem',
                    fontWeight: 700, outline: 'none', boxSizing: 'border-box',
                  }}
                />
              )}
            </div>

            {/* Error */}
            {error && (
              <p style={{ color: '#f87171', fontSize: '0.78rem', textAlign: 'center', marginBottom: 12, fontWeight: 600 }}>
                ⚠️ {error}
              </p>
            )}

            {/* Send Button */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleSend}
              disabled={sending || amount <= 0}
              style={{
                width: '100%', padding: '15px',
                background: amount > 0 && amount <= balance
                  ? 'linear-gradient(135deg, #e91e8c, #9b27af)'
                  : 'rgba(255,255,255,0.08)',
                border: 'none', borderRadius: 16,
                color: '#fff', fontWeight: 800, fontSize: '1rem',
                cursor: amount > 0 && amount <= balance && !sending ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                boxShadow: amount > 0 && amount <= balance ? '0 6px 24px rgba(233,30,140,0.4)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {sending ? (
                <>
                  <motion.span
                    animate={{ rotate: 360 }}
                    transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                    style={{ display: 'inline-block' }}
                  >⏳</motion.span>
                  Gönderiliyor...
                </>
              ) : (
                <>
                  <Gift size={18} />
                  {amount > 0 ? `${amount} Jeton Gönder` : 'Miktar Seç'}
                </>
              )}
            </motion.button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
