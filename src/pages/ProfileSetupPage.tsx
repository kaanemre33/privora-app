import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Loader2, User, AtSign, FileText, Sparkles } from 'lucide-react';
import { api, AuthUser } from '@/lib/api';

interface Props {
  currentUser: AuthUser;
  onComplete: (updatedUser: AuthUser) => void;
}

type CheckState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

function suggestHandle(name: string): string {
  const TR: Record<string, string> = { ı:'i', ğ:'g', ş:'s', ç:'c', ö:'o', ü:'u', İ:'i', Ğ:'g', Ş:'s', Ç:'c', Ö:'o', Ü:'u' };
  return (name || '')
    .split('').map(c => TR[c] ?? c).join('')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 25) || 'kullanici';
}

export function ProfileSetupPage({ currentUser, onComplete }: Props) {
  const [step, setStep] = useState<'welcome' | 'form'>('welcome');
  const [handle, setHandle] = useState('');
  const [displayName, setDisplayName] = useState(currentUser.displayName || '');
  const [bio, setBio] = useState('');
  const [checkState, setCheckState] = useState<CheckState>('idle');
  const [checkMsg, setCheckMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const checkTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Form adımına geçince otomatik handle öner
  useEffect(() => {
    if (step === 'form' && !handle) {
      const base = currentUser.displayName || currentUser.username || '';
      setHandle(suggestHandle(base));
    }
  }, [step]);

  useEffect(() => {
    if (!handle) { setCheckState('idle'); setCheckMsg(''); return; }

    // Basit format kontrolü anında yap — API'ye gitme
    if (handle.length < 3) {
      setCheckState('invalid');
      setCheckMsg('En az 3 karakter gerekli');
      return;
    }
    if (!/^[a-z0-9_]+$/.test(handle)) {
      setCheckState('invalid');
      setCheckMsg('Sadece küçük harf, rakam ve _ kullanılabilir');
      return;
    }

    // Geçerli format → API'ye gönder (debounce 500ms)
    if (checkTimeout.current) clearTimeout(checkTimeout.current);
    setCheckState('checking');
    let cancelled = false;

    checkTimeout.current = setTimeout(async () => {
      try {
        const res = await api.auth.checkHandle(handle);
        if (cancelled) return;
        if (res.error) {
          setCheckState('invalid');
          setCheckMsg(res.error);
        } else if (res.available) {
          setCheckState('available');
          setCheckMsg('Kullanılabilir!');
        } else {
          setCheckState('taken');
          setCheckMsg('Bu kullanıcı adı alınmış');
        }
      } catch {
        if (cancelled) return;
        setCheckState('idle');
        setCheckMsg('');
      }
    }, 500);

    return () => {
      cancelled = true;
      if (checkTimeout.current) clearTimeout(checkTimeout.current);
    };
  }, [handle]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkState !== 'available' || !displayName.trim()) return;
    setSaving(true);
    setError('');
    try {
      const updated = await api.auth.setupProfile(handle, displayName.trim(), bio.trim() || undefined);
      onComplete(updated);
    } catch (err) {
      setError((err as Error).message);
    }
    setSaving(false);
  };

  const checkIcon = () => {
    if (checkState === 'checking') return <Loader2 size={16} className="animate-spin" style={{ color: '#a78bfa' }} />;
    if (checkState === 'available') return <CheckCircle size={16} style={{ color: '#4ade80' }} />;
    if (checkState === 'taken' || checkState === 'invalid') return <XCircle size={16} style={{ color: '#f87171' }} />;
    return null;
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0010 0%, #12001f 50%, #0a0010 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    }}>
      {/* Glow blobs */}
      <div style={{ position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        <div style={{ position: 'absolute', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(233,30,140,0.12) 0%, transparent 70%)', top: '10%', left: '-10%', filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', width: 300, height: 300, borderRadius: '50%', background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)', bottom: '20%', right: '-5%', filter: 'blur(60px)' }} />
      </div>

      <AnimatePresence mode="wait">
        {step === 'welcome' ? (
          <motion.div
            key="welcome"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
            style={{ textAlign: 'center', maxWidth: 360, width: '100%', zIndex: 1 }}
          >
            {/* Logo */}
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring' }}
              style={{ marginBottom: 32 }}
            >
              <div style={{
                width: 80, height: 80, borderRadius: '50%', margin: '0 auto 16px',
                background: 'linear-gradient(135deg, #e91e8c, #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 0 40px rgba(233,30,140,0.4)',
              }}>
                <Sparkles size={36} style={{ color: '#fff' }} />
              </div>
              <h1 style={{ fontSize: '2.2rem', fontWeight: 900, color: '#fff', margin: 0, letterSpacing: '-0.02em' }}>
                PRIVORA
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', marginTop: 4 }}>
                Özel içeriklerin yeni adresi
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 20,
                padding: '32px 24px',
                marginBottom: 24,
                backdropFilter: 'blur(20px)',
              }}
            >
              <h2 style={{ color: '#fff', fontSize: '1.4rem', fontWeight: 700, marginBottom: 12, margin: '0 0 12px' }}>
                Hoş geldin! 👋
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.95rem', lineHeight: 1.6, margin: 0 }}>
                Platformumuza katıldığın için teşekkürler. Seni tanımamız için birkaç bilgi almamız gerekiyor.
              </p>
            </motion.div>

            <motion.button
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setStep('form')}
              style={{
                width: '100%', padding: '16px', borderRadius: 14,
                background: 'linear-gradient(135deg, #e91e8c, #7c3aed)',
                border: 'none', color: '#fff', fontSize: '1rem', fontWeight: 700,
                cursor: 'pointer', letterSpacing: '0.02em',
                boxShadow: '0 8px 32px rgba(233,30,140,0.4)',
              }}
            >
              Profili Oluştur →
            </motion.button>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0, x: 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -60 }}
            style={{ width: '100%', maxWidth: 420, zIndex: 1 }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 28 }}>
              <div style={{
                width: 60, height: 60, borderRadius: '50%',
                background: 'linear-gradient(135deg, #e91e8c, #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 12px',
                boxShadow: '0 0 30px rgba(233,30,140,0.35)',
              }}>
                <User size={26} style={{ color: '#fff' }} />
              </div>
              <h2 style={{ color: '#fff', fontSize: '1.5rem', fontWeight: 800, margin: 0 }}>
                Profilini Oluştur
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem', marginTop: 6 }}>
                Bu bilgiler herkese görünür olacak
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

              {/* Görünen Ad */}
              <div>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Görünen Ad *
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                  <input
                    type="text"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    placeholder="Adın ve soyadın"
                    maxLength={50}
                    required
                    style={{
                      width: '100%', padding: '14px 14px 14px 40px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 12, color: '#fff', fontSize: '0.95rem',
                      outline: 'none', boxSizing: 'border-box',
                      transition: 'border-color 0.2s',
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(233,30,140,0.6)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                  />
                </div>
                <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem', marginTop: 4 }}>
                  Uygulamada görünecek isminiz
                </p>
              </div>

              {/* Kullanıcı Adı */}
              <div>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Kullanıcı Adı *
                </label>
                <div style={{ position: 'relative' }}>
                  <AtSign size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
                  <input
                    type="text"
                    value={handle}
                    onChange={e => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 30))}
                    placeholder="kullanici_adi"
                    minLength={3}
                    maxLength={30}
                    required
                    style={{
                      width: '100%', padding: '14px 40px 14px 40px',
                      background: 'rgba(255,255,255,0.08)',
                      border: `1px solid ${checkState === 'available' ? 'rgba(74,222,128,0.5)' : checkState === 'taken' || checkState === 'invalid' ? 'rgba(248,113,113,0.5)' : 'rgba(255,255,255,0.15)'}`,
                      borderRadius: 12, color: '#fff', fontSize: '0.95rem',
                      outline: 'none', boxSizing: 'border-box',
                      transition: 'border-color 0.2s',
                    }}
                  />
                  <div style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)' }}>
                    {checkIcon()}
                  </div>
                </div>
                {handle && (
                  <p style={{
                    fontSize: '0.75rem', marginTop: 4,
                    color: checkState === 'available' ? '#4ade80' : checkState === 'checking' ? 'rgba(255,255,255,0.5)' : '#f87171',
                  }}>
                    {checkState === 'checking' ? 'Kontrol ediliyor...' : checkMsg}
                  </p>
                )}
                {!handle && (
                  <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem', marginTop: 4 }}>
                    3-30 karakter, harf/rakam/alt çizgi. Bir kez seçilir, değiştirilemez.
                  </p>
                )}
              </div>

              {/* Bio */}
              <div>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                  Hakkında <span style={{ color: 'rgba(255,255,255,0.3)', fontWeight: 400 }}>(isteğe bağlı)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <FileText size={16} style={{ position: 'absolute', left: 14, top: 14, color: 'rgba(255,255,255,0.4)' }} />
                  <textarea
                    value={bio}
                    onChange={e => setBio(e.target.value.slice(0, 200))}
                    placeholder="Kendini kısaca tanıt..."
                    rows={3}
                    style={{
                      width: '100%', padding: '14px 14px 14px 40px',
                      background: 'rgba(255,255,255,0.08)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 12, color: '#fff', fontSize: '0.9rem',
                      outline: 'none', resize: 'none', boxSizing: 'border-box',
                      fontFamily: 'inherit', lineHeight: 1.5,
                    }}
                    onFocus={e => { e.currentTarget.style.borderColor = 'rgba(233,30,140,0.6)'; }}
                    onBlur={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)'; }}
                  />
                </div>
                <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.75rem', marginTop: 4, textAlign: 'right' }}>
                  {bio.length}/200
                </p>
              </div>

              {error && (
                <div style={{
                  background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)',
                  borderRadius: 10, padding: '12px 14px', color: '#fca5a5', fontSize: '0.85rem',
                }}>
                  {error}
                </div>
              )}

              {/* Durum özeti */}
              {(() => {
                const noName = !displayName.trim();
                const noHandle = !handle;
                if (saving) return null;
                if (noName) return (
                  <p style={{ textAlign: 'center', color: '#f87171', fontSize: '0.8rem' }}>
                    ↑ Görünen adını doldur
                  </p>
                );
                if (noHandle) return (
                  <p style={{ textAlign: 'center', color: '#f87171', fontSize: '0.8rem' }}>
                    ↑ Kullanıcı adı seç
                  </p>
                );
                if (checkState === 'checking') return (
                  <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <Loader2 size={13} className="animate-spin" /> Kullanıcı adı kontrol ediliyor...
                  </p>
                );
                if (checkState === 'taken' || checkState === 'invalid') return (
                  <p style={{ textAlign: 'center', color: '#f87171', fontSize: '0.8rem' }}>
                    ↑ Farklı bir kullanıcı adı seç
                  </p>
                );
                return null;
              })()}

              <motion.button
                type="submit"
                disabled={saving || checkState !== 'available' || !displayName.trim() || !handle}
                whileHover={(!saving && checkState === 'available' && displayName.trim() && handle) ? { scale: 1.02 } : {}}
                whileTap={(!saving && checkState === 'available' && displayName.trim() && handle) ? { scale: 0.98 } : {}}
                style={{
                  width: '100%', padding: '16px',
                  borderRadius: 14,
                  background: (saving || checkState !== 'available' || !displayName.trim() || !handle)
                    ? 'rgba(255,255,255,0.1)'
                    : 'linear-gradient(135deg, #e91e8c, #7c3aed)',
                  border: 'none', color: (saving || checkState !== 'available' || !displayName.trim() || !handle) ? 'rgba(255,255,255,0.4)' : '#fff',
                  fontSize: '1rem', fontWeight: 700,
                  cursor: (saving || checkState !== 'available' || !displayName.trim() || !handle) ? 'not-allowed' : 'pointer',
                  letterSpacing: '0.02em', marginTop: 4,
                  transition: 'background 0.3s',
                  boxShadow: (checkState === 'available' && displayName.trim() && handle) ? '0 8px 32px rgba(233,30,140,0.4)' : 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                }}
              >
                {saving ? (
                  <><Loader2 size={18} className="animate-spin" /> Kaydediliyor...</>
                ) : checkState === 'available' && displayName.trim() && handle ? (
                  'Profili Tamamla 🎉'
                ) : (
                  'Profili Tamamla'
                )}
              </motion.button>
            </form>

            <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.75rem', textAlign: 'center', marginTop: 16, lineHeight: 1.5 }}>
              Kullanıcı adın bir kez seçilir. Görünen adını daha sonra değiştirebilirsin.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
