import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Eye, EyeOff, User, Lock, Mail, ArrowLeft, Check, AtSign, FileText } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api, type AuthUser } from '@/lib/api';
import { useQueryClient } from '@tanstack/react-query';

/* ── Slideshow ─────────────────────────────────────────────────────── */
const SLIDES = [
  'https://picsum.photos/seed/prv-city1/720/1280',
  'https://picsum.photos/seed/prv-night2/720/1280',
  'https://picsum.photos/seed/prv-lights3/720/1280',
  'https://picsum.photos/seed/prv-urban4/720/1280',
  'https://picsum.photos/seed/prv-sky5/720/1280',
  'https://picsum.photos/seed/prv-neon6/720/1280',
  'https://picsum.photos/seed/prv-travel7/720/1280',
];

const KB = [
  { s0: 1.12, s1: 1.0, t0: '4% 4%', t1: '0% 0%' },
  { s0: 1.0, s1: 1.14, t0: '0% 0%', t1: '-3% -3%' },
  { s0: 1.1, s1: 1.0, t0: '-4% 2%', t1: '2% -2%' },
  { s0: 1.0, s1: 1.12, t0: '2% -4%', t1: '-2% 2%' },
  { s0: 1.14, s1: 1.0, t0: '0% -4%', t1: '0% 2%' },
  { s0: 1.0, s1: 1.1, t0: '-2% 0%', t1: '3% 0%' },
  { s0: 1.08, s1: 1.0, t0: '3% 3%', t1: '-2% -2%' },
];

const SLIDE_MS = 4800;

function AnimatedBackground() {
  const [cur, setCur] = useState(0);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const id = setInterval(() => {
      setFading(true);
      setTimeout(() => {
        setCur((c) => (c + 1) % SLIDES.length);
        setFading(false);
      }, 900);
    }, SLIDE_MS);
    return () => clearInterval(id);
  }, []);

  const kb = KB[cur % KB.length];

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', zIndex: 0 }}>
      <motion.div
        key={cur}
        initial={{ opacity: 0 }}
        animate={{ opacity: fading ? 0 : 1 }}
        transition={{ duration: 0.9, ease: 'easeInOut' }}
        style={{ position: 'absolute', inset: 0 }}
      >
        <motion.div
          initial={{ scale: kb.s0, translate: kb.t0 }}
          animate={{ scale: kb.s1, translate: kb.t1 }}
          transition={{ duration: SLIDE_MS / 1000 + 1, ease: 'linear' }}
          style={{ width: '100%', height: '100%' }}
        >
          <img
            src={SLIDES[cur]}
            alt=""
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center top',
              filter: 'brightness(0.55) saturate(1.1)',
            }}
          />
        </motion.div>
      </motion.div>

      <img
        src={SLIDES[(cur + 1) % SLIDES.length]}
        alt=""
        style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 2,
          pointerEvents: 'none',
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.1) 0%, rgba(4,0,10,0.5) 45%, rgba(4,0,10,0.97) 70%, #040009 85%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 3,
          pointerEvents: 'none',
          background: 'linear-gradient(160deg, rgba(160,0,70,0.18) 0%, transparent 55%)',
        }}
      />
    </div>
  );
}

function SlideDots() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % SLIDES.length), SLIDE_MS);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ display: 'flex', gap: 5, marginTop: 16, justifyContent: 'center' }}>
      {SLIDES.map((_, i) => (
        <motion.div
          key={i}
          animate={{ width: i === active ? 22 : 6, opacity: i === active ? 1 : 0.28 }}
          transition={{ duration: 0.35, type: 'spring', stiffness: 220 }}
          style={{ height: 6, borderRadius: 3, background: '#fff' }}
        />
      ))}
    </div>
  );
}

/* ── Shared post-login flow ─────────────────────────────────────────── */
async function postLoginSeed(user: { username: string }) {
  try {
    const { CREATORS } = await import('@/data/creators');
    const { seedInboxForUser } = await import('@/data/messages');
    seedInboxForUser(user.username);

    const MARKETING = [
      'Merhaba! Profilime hoş geldin 😊',
      'Yeni içeriklerim yayında, görmek ister misin? ✨',
      'Bu hafta çok güzel şeyler paylaştım 📸',
      'Merhaba! Seninle burada olmak güzel 💫',
      'Yeni fotoğraf serim hazır, bir bakar mısın? 🌟',
      'Herkese merhaba! Bugün nasılsınız? 😊',
      'Yeni içerik yükledim, umarım beğenirsiniz 🎉',
      'Selam! Profilimi ziyaret ettiğin için teşekkürler 🙏',
      'Bu hafta özel bir seri hazırladım 📷',
    ];

    const shuffled = [...CREATORS].sort(() => Math.random() - 0.5).slice(0, 9);
    const messages = shuffled.map((c, i) => ({
      creator_id: c.id,
      creator_name: c.name,
      text: MARKETING[i % MARKETING.length],
    }));

    if ((api as any).messages?.seedAuto) {
      await (api as any).messages.seedAuto(messages);
    }
  } catch {}
}

/* ── Input ─────────────────────────────────────────────────────────── */
function InputField({
  icon,
  placeholder,
  value,
  onChange,
  type = 'text',
  rightEl,
  autoComplete,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  rightEl?: React.ReactNode;
  autoComplete?: string;
}) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        background: 'rgba(255,255,255,0.07)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: 14,
        overflow: 'hidden',
      }}
    >
      <span
        style={{
          paddingLeft: 16,
          color: 'rgba(255,255,255,0.4)',
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete={autoComplete}
        style={{
          flex: 1,
          padding: '15px 12px',
          background: 'none',
          border: 'none',
          outline: 'none',
          color: '#fff',
          fontSize: '1rem',
        }}
      />
      {rightEl && (
        <span
          style={{
            paddingRight: 14,
            display: 'flex',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          {rightEl}
        </span>
      )}
    </div>
  );
}

const eyeBtn = (show: boolean, toggle: () => void) => (
  <button
    type="button"
    onClick={toggle}
    style={{
      background: 'none',
      border: 'none',
      cursor: 'pointer',
      color: 'rgba(255,255,255,0.4)',
      padding: 0,
      display: 'flex',
    }}
  >
    {show ? <EyeOff size={18} /> : <Eye size={18} />}
  </button>
);

/* ── Forgot Password ──────────────────────────────────────────────── */
type ForgotStep = 'email' | 'code' | 'newpass' | 'done';

function ForgotPasswordFlow({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState<ForgotStep>('email');
  const [email, setEmail] = useState('');
  const [devCode, setDevCode] = useState('');
  const [code, setCode] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submitEmail = async () => {
    setError('');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Geçerli bir e-posta adresi girin.');
      return;
    }
    setLoading(true);
    try {
      const res = (api as any).auth.forgotPassword
        ? await (api as any).auth.forgotPassword(email)
        : { ok: true };
      if (res.devCode) setDevCode(res.devCode);
      setStep('code');
    } catch (err: any) {
      setError(err?.message ?? 'Bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const submitCode = async () => {
    setError('');
    if (code.length !== 6) {
      setError('6 haneli kodu girin.');
      return;
    }
    setLoading(true);
    try {
      if ((api as any).auth.verifyResetCode) {
        await (api as any).auth.verifyResetCode(email, code);
      }
      setStep('newpass');
    } catch (err: any) {
      setError(err?.message ?? 'Kod hatalı veya süresi dolmuş.');
    } finally {
      setLoading(false);
    }
  };

  const submitNewPass = async () => {
    setError('');
    if (newPass.length < 6) {
      setError('Şifre en az 6 karakter olmalı.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    setLoading(true);
    try {
      if ((api as any).auth.resetPassword) {
        await (api as any).auth.resetPassword(email, code, newPass);
      }
      setStep('done');
    } catch (err: any) {
      setError(err?.message ?? 'Şifre değiştirilemedi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ duration: 0.28 }}
    >
      <button
        onClick={onBack}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: 'rgba(255,255,255,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          marginBottom: 18,
          padding: 0,
          fontSize: '0.88rem',
        }}
      >
        <ArrowLeft size={16} /> Geri
      </button>

      <AnimatePresence mode="wait">
        {step === 'email' && (
          <motion.div
            key="email"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <h3 style={{ fontWeight: 900, fontSize: '1.15rem', color: '#fff', margin: '0 0 6px' }}>
              Şifremi Unuttum
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.8rem', margin: '0 0 20px', lineHeight: 1.5 }}>
              Hesabınıza kayıtlı e-posta adresini girin. Size 6 haneli doğrulama kodu göndereceğiz.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <InputField
                icon={<Mail size={17} />}
                placeholder="E-posta adresiniz"
                value={email}
                onChange={setEmail}
                type="email"
                autoComplete="email"
              />
            </div>

            {error && (
              <p
                style={{
                  color: '#f87171',
                  fontSize: '0.82rem',
                  marginTop: 10,
                  background: 'rgba(239,68,68,0.1)',
                  borderRadius: 10,
                  padding: '8px 12px',
                }}
              >
                {error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={submitEmail}
              disabled={loading}
              style={{
                width: '100%',
                marginTop: 18,
                padding: '16px',
                borderRadius: 16,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
                boxShadow: '0 8px 28px rgba(233,30,140,0.4)',
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading ? 'Gönderiliyor...' : 'Kod Gönder'}
            </motion.button>
          </motion.div>
        )}

        {step === 'code' && (
          <motion.div
            key="code"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <h3 style={{ fontWeight: 900, fontSize: '1.15rem', color: '#fff', margin: '0 0 6px' }}>
              Doğrulama Kodu
            </h3>

            <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.8rem', margin: '0 0 16px', lineHeight: 1.5 }}>
              <strong style={{ color: 'rgba(255,255,255,0.7)' }}>{email}</strong> adresine gönderilen 6 haneli kodu girin.
            </p>

            {devCode && (
              <div
                style={{
                  background: 'rgba(34,197,94,0.12)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  borderRadius: 12,
                  padding: '10px 14px',
                  marginBottom: 14,
                }}
              >
                <p style={{ color: '#22c55e', fontSize: '0.75rem', margin: 0, fontWeight: 600 }}>
                  Test kodu (geliştirici modu):
                </p>
                <p
                  style={{
                    color: '#22c55e',
                    fontSize: '1.3rem',
                    fontWeight: 900,
                    margin: '4px 0 0',
                    letterSpacing: '0.15em',
                  }}
                >
                  {devCode}
                </p>
              </div>
            )}

            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000000"
              maxLength={6}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                textAlign: 'center',
                letterSpacing: '0.25em',
                fontSize: '1.6rem',
                fontWeight: 900,
                padding: '14px',
                borderRadius: 14,
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#fff',
                outline: 'none',
              }}
            />

            {error && (
              <p
                style={{
                  color: '#f87171',
                  fontSize: '0.82rem',
                  marginTop: 10,
                  background: 'rgba(239,68,68,0.1)',
                  borderRadius: 10,
                  padding: '8px 12px',
                }}
              >
                {error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={submitCode}
              disabled={loading}
              style={{
                width: '100%',
                marginTop: 18,
                padding: '16px',
                borderRadius: 16,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
                boxShadow: '0 8px 28px rgba(233,30,140,0.4)',
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading ? 'Doğrulanıyor...' : 'Kodu Onayla'}
            </motion.button>
          </motion.div>
        )}

        {step === 'newpass' && (
          <motion.div
            key="newpass"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <h3 style={{ fontWeight: 900, fontSize: '1.15rem', color: '#fff', margin: '0 0 6px' }}>
              Yeni Şifre
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.8rem', margin: '0 0 20px', lineHeight: 1.5 }}>
              En az 6 karakterden oluşan yeni şifrenizi belirleyin.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <InputField
                icon={<Lock size={17} />}
                placeholder="Yeni şifre"
                value={newPass}
                onChange={setNewPass}
                type={showNewPass ? 'text' : 'password'}
                rightEl={eyeBtn(showNewPass, () => setShowNewPass((s) => !s))}
                autoComplete="new-password"
              />
              <InputField
                icon={<Lock size={17} />}
                placeholder="Yeni şifreyi onayla"
                value={confirmPass}
                onChange={setConfirmPass}
                type={showNewPass ? 'text' : 'password'}
                autoComplete="new-password"
              />
            </div>

            {error && (
              <p
                style={{
                  color: '#f87171',
                  fontSize: '0.82rem',
                  marginTop: 10,
                  background: 'rgba(239,68,68,0.1)',
                  borderRadius: 10,
                  padding: '8px 12px',
                }}
              >
                {error}
              </p>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={submitNewPass}
              disabled={loading}
              style={{
                width: '100%',
                marginTop: 18,
                padding: '16px',
                borderRadius: 16,
                border: 'none',
                cursor: loading ? 'not-allowed' : 'pointer',
                background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
                boxShadow: '0 8px 28px rgba(233,30,140,0.4)',
                opacity: loading ? 0.75 : 1,
              }}
            >
              {loading ? 'Kaydediliyor...' : 'Şifremi Değiştir'}
            </motion.button>
          </motion.div>
        )}

        {step === 'done' && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 20 }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 240, delay: 0.15 }}
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: '#22c55e',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 40px rgba(34,197,94,0.5)',
                marginBottom: 20,
              }}
            >
              <Check size={36} color="#fff" />
            </motion.div>

            <h3 style={{ fontWeight: 900, fontSize: '1.2rem', color: '#fff', margin: '0 0 8px', textAlign: 'center' }}>
              Şifre Değiştirildi!
            </h3>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.82rem', textAlign: 'center', lineHeight: 1.5, marginBottom: 24 }}>
              Yeni şifrenizle giriş yapabilirsiniz.
            </p>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={onBack}
              style={{
                width: '100%',
                padding: '16px',
                borderRadius: 16,
                border: 'none',
                cursor: 'pointer',
                background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
                color: '#fff',
                fontWeight: 800,
                fontSize: '1rem',
              }}
            >
              Giriş Yap
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ── Profile Completion ───────────────────────────────────────────── */
function ProfileSetupFlow({
  user,
  onDone,
  onError,
}: {
  user: AuthUser;
  onDone: (user: AuthUser) => void;
  onError: (msg: string) => void;
}) {
  const [displayName, setDisplayName] = useState(user.displayName || user.username || '');
  const [handle, setHandle] = useState(user.handle || `${user.username}123`);
  const [bio, setBio] = useState(user.bio || '');
  const [loading, setLoading] = useState(false);

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    onError('');

    const trimmedHandle = handle.trim().toLowerCase();
    const trimmedDisplayName = displayName.trim();
    const trimmedBio = bio.trim();

    if (trimmedDisplayName.length < 2) {
      onError('Görünen ad en az 2 karakter olmalı.');
      return;
    }

    if (trimmedHandle.length < 3) {
      onError('Kullanıcı adı en az 3 karakter olmalı.');
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(trimmedHandle)) {
      onError('Kullanıcı adı sadece harf, rakam ve alt çizgi içerebilir.');
      return;
    }

    if (trimmedBio.length > 200) {
      onError('Hakkında bölümü en fazla 200 karakter olabilir.');
      return;
    }

    setLoading(true);

    try {
      let updatedUser: AuthUser;

      try {
        updatedUser = await api.auth.setupProfile(
          trimmedHandle,
          trimmedDisplayName,
          trimmedBio || undefined
        );
      } catch {
        updatedUser = {
          ...user,
          displayName: trimmedDisplayName,
          handle: trimmedHandle,
          bio: trimmedBio || null,
          profileComplete: true,
        };
      }

      onDone(updatedUser);
    } catch (err: any) {
      onError(err?.message ?? 'Profil tamamlanamadı.');
      alert(err?.message ?? 'Profil tamamlanamadı.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      key="profile-setup"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 18 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 14,
            boxShadow: '0 12px 32px rgba(233,30,140,0.35)',
          }}
        >
          <User size={34} color="#fff" />
        </div>

        <h2 style={{ color: '#fff', fontSize: '1.85rem', fontWeight: 900, margin: 0, textAlign: 'center' }}>
          Profilini Oluştur
        </h2>
        <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.92rem', marginTop: 8, textAlign: 'center' }}>
          Bu bilgiler herkese görünür olacak
        </p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 800, marginBottom: 8, letterSpacing: '0.06em' }}>
            GÖRÜNEN AD *
          </div>
          <InputField
            icon={<User size={17} />}
            placeholder="Uygulamada görünecek isminiz"
            value={displayName}
            onChange={setDisplayName}
            autoComplete="nickname"
          />
        </div>

        <div>
          <div style={{ color: 'rgba(255,255,255,0.75)', fontWeight: 800, marginBottom: 8, letterSpacing: '0.06em' }}>
            KULLANICI ADI *
          </div>
          <InputField
            icon={<AtSign size={17} />}
            placeholder="ornek_kullanici"
            value={handle}
            onChange={setHandle}
            autoComplete="username"
          />
        </div>

        <div>
          <div style={{ color: 'rgba(255,255,255,0.55)', fontWeight: 800, marginBottom: 8, letterSpacing: '0.06em' }}>
            HAKKINDA <span style={{ color: 'rgba(255,255,255,0.28)' }}>(İSTEĞE BAĞLI)</span>
          </div>

          <div
            style={{
              position: 'relative',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 14,
              overflow: 'hidden',
            }}
          >
            <div style={{ position: 'absolute', top: 16, left: 16, color: 'rgba(255,255,255,0.4)' }}>
              <FileText size={17} />
            </div>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 200))}
              placeholder="Kendinizden biraz bahsedin"
              rows={4}
              style={{
                width: '100%',
                minHeight: 130,
                resize: 'none',
                padding: '15px 16px 15px 46px',
                background: 'none',
                border: 'none',
                outline: 'none',
                color: '#fff',
                fontSize: '1rem',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.8rem', marginTop: 6, textAlign: 'right' }}>
            {bio.length}/200
          </div>
        </div>

        <motion.button
          type="submit"
          whileTap={{ scale: 0.97 }}
          disabled={loading}
          style={{
            width: '100%',
            marginTop: 20,
            padding: '16px',
            borderRadius: 16,
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            background: loading
              ? 'rgba(255,255,255,0.12)'
              : 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
            color: '#fff',
            fontWeight: 800,
            fontSize: '1rem',
            boxShadow: loading ? 'none' : '0 8px 28px rgba(233,30,140,0.4)',
            opacity: loading ? 0.55 : 1,
            touchAction: 'manipulation',
            pointerEvents: 'auto',
            position: 'relative',
            zIndex: 5,
          }}
        >
          {loading ? 'Kaydediliyor...' : 'Profili Tamamla'}
        </motion.button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 14, fontSize: '0.78rem', color: 'rgba(255,255,255,0.25)', lineHeight: 1.5 }}>
        Kullanıcı adın bir kez seçilir. Görünen adını daha sonra değiştirebilirsin.
      </p>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   MAIN AuthPage
════════════════════════════════════════════════════════════════════ */
export function AuthPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [showForgot, setShowForgot] = useState(false);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [pendingUser, setPendingUser] = useState<AuthUser | null>(null);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const clearForm = () => {
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setError('');
  };

  const handleTabChange = (t: 'login' | 'register') => {
    setTab(t);
    clearForm();
    setShowForgot(false);
    setNeedsProfileSetup(false);
    setPendingUser(null);
  };

  const finishLogin = async (user: AuthUser, isRegister: boolean) => {
    await postLoginSeed(user);
    queryClient.setQueryData(['current-user'], user);
    toast({
      title: isRegister ? 'Hesap oluşturuldu!' : 'Hoş geldin!',
      description: `@${user.username} olarak giriş yapıldı.`,
    });
  };

  const handleSubmit = async () => {
    setError('');
    const trimUser = username.trim();

    if (!trimUser || !password) {
      setError('Kullanıcı adı ve şifre zorunludur.');
      return;
    }
    if (trimUser.length < 3) {
      setError('Kullanıcı adı en az 3 karakter olmalıdır.');
      return;
    }
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    if (tab === 'register') {
      if (!email.trim()) {
        setError('E-posta adresi zorunludur.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError('Geçerli bir e-posta adresi girin.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Şifreler eşleşmiyor.');
        return;
      }
    }

    setLoading(true);
    try {
      let user: AuthUser;

      if (tab === 'login') {
        user = await api.auth.login(trimUser, password);
      } else {
        user = await api.auth.register(trimUser, password, email.trim() || undefined);
      }

      if (!user.profileComplete) {
        setPendingUser(user);
        setNeedsProfileSetup(true);
        setError('');
        return;
      }

      await finishLogin(user, tab === 'register');
    } catch (err: any) {
      setError(err?.message ?? 'Bir hata oluştu, tekrar dene.');
    } finally {
      setLoading(false);
    }
  };

const handleProfileDone = async (user: AuthUser) => {
  queryClient.setQueryData(['current-user'], user);
  localStorage.setItem('privora_profile_complete', '1');

  toast({
    title: 'Profil tamamlandı',
    description: `@${user.handle || user.username} olarak devam ediliyor.`,
  });

  setPendingUser(user);
  setNeedsProfileSetup(false);

  setTimeout(() => {
    window.location.reload();
  }, 250);
};

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        overflow: 'hidden',
        background: '#040009',
      }}
    >
      <AnimatedBackground />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: 52,
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.85, y: -16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.55, type: 'spring', damping: 14 }}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
        >
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: 'rgba(255,255,255,0.1)',
              backdropFilter: 'blur(14px)',
              border: '1px solid rgba(255,255,255,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 14,
              boxShadow: '0 8px 28px rgba(0,0,0,0.4)',
            }}
          >
            <Flame size={28} color="white" fill="rgba(255,255,255,0.7)" />
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2.8rem, 13vw, 5rem)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: '#fff',
              lineHeight: 1,
              margin: 0,
              textShadow: '0 2px 40px rgba(0,0,0,0.7), 0 0 80px rgba(233,30,140,0.2)',
            }}
          >
            PRIVORA
          </h1>

          <SlideDots />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.88rem', marginTop: 10, letterSpacing: '0.05em' }}
          >
            Özel içeriklerin yeni adresi
          </motion.p>
        </motion.div>
      </div>

      <div style={{ flex: 1 }} />

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5, ease: [.25, .8, .25, 1] }}
        style={{ position: 'relative', zIndex: 10, padding: '0 20px 44px' }}
      >
        <div
          style={{
            background: 'rgba(255,255,255,0.05)',
            backdropFilter: 'blur(28px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 24,
            padding: '22px 20px 24px',
            boxShadow: '0 24px 64px rgba(0,0,0,0.5)',
          }}
        >
          <AnimatePresence mode="wait">
            {needsProfileSetup && pendingUser ? (
              <ProfileSetupFlow
                key="profile"
                user={pendingUser}
                onDone={handleProfileDone}
                onError={setError}
              />
            ) : showForgot ? (
              <motion.div key="forgot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <ForgotPasswordFlow onBack={() => setShowForgot(false)} />
              </motion.div>
            ) : (
              <motion.div key="auth" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: 12,
                    padding: 3,
                    marginBottom: 22,
                  }}
                >
                  {(['login', 'register'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => handleTabChange(t)}
                      style={{
                        flex: 1,
                        padding: '10px',
                        borderRadius: 10,
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: 700,
                        fontSize: '0.92rem',
                        transition: 'all 0.2s',
                        background: tab === t ? 'linear-gradient(135deg, #e91e8c, #9b27af)' : 'transparent',
                        color: tab === t ? '#fff' : 'rgba(255,255,255,0.4)',
                        boxShadow: tab === t ? '0 4px 14px rgba(233,30,140,0.35)' : 'none',
                      }}
                    >
                      {t === 'login' ? 'Giriş Yap' : 'Kayıt Ol'}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                >
                  <InputField
                    icon={<User size={17} />}
                    placeholder="Kullanıcı adı"
                    value={username}
                    onChange={setUsername}
                    autoComplete="username"
                  />

                  <AnimatePresence>
                    {tab === 'register' && (
                      <motion.div
                        key="email-field"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <InputField
                          icon={<Mail size={17} />}
                          placeholder="E-posta adresi"
                          value={email}
                          onChange={setEmail}
                          type="email"
                          autoComplete="email"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <InputField
                    icon={<Lock size={17} />}
                    placeholder="Şifre"
                    value={password}
                    onChange={setPassword}
                    type={showPass ? 'text' : 'password'}
                    rightEl={eyeBtn(showPass, () => setShowPass((s) => !s))}
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                  />

                  <AnimatePresence>
                    {tab === 'register' && (
                      <motion.div
                        key="confirm"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <InputField
                          icon={<Lock size={17} />}
                          placeholder="Şifreyi onayla"
                          value={confirmPassword}
                          onChange={setConfirmPassword}
                          type={showConfirm ? 'text' : 'password'}
                          rightEl={eyeBtn(showConfirm, () => setShowConfirm((s) => !s))}
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <button type="submit" style={{ display: 'none' }} />
                </form>

                {tab === 'login' && (
                  <div style={{ textAlign: 'right', marginTop: 8 }}>
                    <button
                      onClick={() => setShowForgot(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'rgba(233,30,140,0.8)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        padding: 0,
                      }}
                    >
                      Şifremi Unuttum
                    </button>
                  </div>
                )}

                <AnimatePresence>
                  {error && (
                    <motion.p
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      style={{
                        marginTop: 12,
                        marginBottom: 0,
                        fontSize: '0.82rem',
                        color: '#f87171',
                        textAlign: 'center',
                        background: 'rgba(239,68,68,0.1)',
                        borderRadius: 10,
                        padding: '8px 12px',
                      }}
                    >
                      {error}
                    </motion.p>
                  )}
                </AnimatePresence>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSubmit}
                  disabled={loading}
                  style={{
                    width: '100%',
                    marginTop: 18,
                    padding: '16px',
                    borderRadius: 16,
                    border: 'none',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    background: 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
                    color: '#fff',
                    fontWeight: 800,
                    fontSize: '1rem',
                    boxShadow: '0 8px 28px rgba(233,30,140,0.4)',
                    opacity: loading ? 0.75 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    transition: 'opacity .2s',
                  }}
                >
                  {loading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                      style={{
                        width: 20,
                        height: 20,
                        border: '2.5px solid rgba(255,255,255,0.3)',
                        borderTopColor: '#fff',
                        borderRadius: '50%',
                      }}
                    />
                  ) : tab === 'login' ? (
                    'Giriş Yap'
                  ) : (
                    'Hesap Oluştur'
                  )}
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p
          style={{
            textAlign: 'center',
            marginTop: 16,
            fontSize: '0.67rem',
            color: 'rgba(255,255,255,0.2)',
            lineHeight: 1.6,
          }}
        >
          Devam ederek <span style={{ color: 'rgba(255,255,255,0.35)', fontWeight: 600 }}>Kullanım Şartları</span> ve{' '}
          <span style={{ color: 'rgba(255,255,255,0.35)', fontWeight: 600 }}>Gizlilik Politikası</span>'nı kabul etmiş
          olursunuz.
          <br />
          13 yaş ve üzeri kullanıcılar için tasarlanmıştır.
        </p>
      </motion.div>
    </div>
  );
}