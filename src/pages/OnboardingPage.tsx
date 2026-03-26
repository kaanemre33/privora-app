import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, MapPin, Shield, Flame, Search, Check, User, Sparkles } from 'lucide-react';

export interface OnboardingData {
  displayName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  interests: string[];
  city?: string;
  locationAllowed: boolean;
}

interface Props {
  username: string;
  onComplete: (data: OnboardingData) => void;
}

const INTERESTS = [
  { id: 'fitness', label: 'Fitness', emoji: '💪' },
  { id: 'lifestyle', label: 'Yaşam Tarzı', emoji: '✨' },
  { id: 'fashion', label: 'Moda', emoji: '👗' },
  { id: 'travel', label: 'Seyahat', emoji: '✈️' },
  { id: 'art', label: 'Sanat', emoji: '🎨' },
  { id: 'music', label: 'Müzik', emoji: '🎵' },
  { id: 'gaming', label: 'Oyun', emoji: '🎮' },
  { id: 'cooking', label: 'Yemek', emoji: '🍳' },
  { id: 'dance', label: 'Dans', emoji: '💃' },
  { id: 'photography', label: 'Fotoğraf', emoji: '📸' },
  { id: 'sports', label: 'Spor', emoji: '⚽' },
  { id: 'wellness', label: 'Sağlık', emoji: '🌿' },
];

const CITIES = [
  'Adana','Adıyaman','Afyonkarahisar','Ağrı','Amasya','Ankara','Antalya','Artvin',
  'Aydın','Balıkesir','Bilecik','Bingöl','Bitlis','Bolu','Burdur','Bursa',
  'Çanakkale','Çankırı','Çorum','Denizli','Diyarbakır','Edirne','Elazığ','Erzincan',
  'Erzurum','Eskişehir','Gaziantep','Giresun','Gümüşhane','Hakkari','Hatay','Isparta',
  'İçel (Mersin)','İstanbul','İzmir','Kars','Kastamonu','Kayseri','Kırklareli',
  'Kırşehir','Kocaeli','Konya','Kütahya','Malatya','Manisa','Kahramanmaraş','Mardin',
  'Muğla','Muş','Nevşehir','Niğde','Ordu','Rize','Sakarya','Samsun','Siirt',
  'Sinop','Sivas','Tekirdağ','Tokat','Trabzon','Tunceli','Şanlıurfa','Uşak',
  'Van','Yozgat','Zonguldak','Aksaray','Bayburt','Karaman','Kırıkkale','Batman',
  'Şırnak','Bartın','Ardahan','Iğdır','Yalova','Karabük','Kilis','Osmaniye','Düzce',
];

const TOTAL_STEPS = 5;

/* ── Shared styles ──────────────────────────────────────────────── */
const inputStyle: React.CSSProperties = {
  width: '100%', background: 'rgba(255,255,255,0.06)',
  border: '1.5px solid rgba(255,255,255,0.12)',
  borderRadius: 16, padding: '17px 20px',
  color: '#fff', fontSize: '1rem', fontWeight: 500,
  outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.2s',
};

const nextBtnStyle: React.CSSProperties = {
  width: '100%',
  background: 'linear-gradient(135deg, #ff2d78 0%, #c0186a 100%)',
  border: 'none', borderRadius: 18, padding: '17px',
  color: '#fff', fontWeight: 800, fontSize: '1rem', cursor: 'pointer',
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  boxShadow: '0 10px 32px rgba(200,24,106,0.45)',
  boxSizing: 'border-box', letterSpacing: '0.01em',
};

const slideVariants = {
  enter: { x: 50, opacity: 0 },
  center: { x: 0, opacity: 1, transition: { duration: 0.32, ease: [.25,.8,.25,1] } },
  exit: { x: -50, opacity: 0, transition: { duration: 0.2 } },
};

/* ── Step icon chip ─────────────────────────────────────────────── */
function StepIcon({ icon, color = '#e91e8c' }: { icon: React.ReactNode; color?: string }) {
  return (
    <div style={{
      width: 52, height: 52, borderRadius: 16,
      background: `${color}22`,
      border: `1px solid ${color}44`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      marginBottom: 18,
    }}>
      {icon}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════
   MAIN
════════════════════════════════════════════════════════════════ */
export function OnboardingPage({ username, onComplete }: Props) {
  const [step, setStep] = useState(0);

  /* step 0 — name */
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName]   = useState('');
  const [nameError, setNameError] = useState('');

  /* step 1 — age */
  const [age, setAge]         = useState('');
  const [ageError, setAgeError] = useState('');

  /* step 2 — gender */
  const [gender, setGender] = useState<'male' | 'female' | 'other' | null>(null);

  /* step 3 — interests */
  const [interests, setInterests] = useState<string[]>([]);

  /* step 4 — location */
  const [city, setCity]             = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [locationAllowed, setLocationAllowed] = useState(false);

  const filteredCities = useMemo(() =>
    citySearch.trim()
      ? CITIES.filter(c => c.toLowerCase().includes(citySearch.toLowerCase()))
      : CITIES,
    [citySearch]
  );

  /* ── Handlers ────────────────────────────────────────────────── */
  const handleNameNext = () => {
    if (!firstName.trim()) { setNameError('Lütfen adınızı girin.'); return; }
    setNameError('');
    setStep(1);
  };

  const handleAgeNext = () => {
    const n = parseInt(age, 10);
    if (!age || isNaN(n)) { setAgeError('Lütfen yaşınızı girin.'); return; }
    if (n < 18) { setAgeError('Bu platforma erişim için 18 yaşında olmanız gerekmektedir.'); return; }
    if (n > 99) { setAgeError('Lütfen geçerli bir yaş girin.'); return; }
    setAgeError('');
    setStep(2);
  };

  const toggleInterest = (id: string) => {
    setInterests(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const finalize = (loc: boolean) => {
    const displayName = [firstName.trim(), lastName.trim()].filter(Boolean).join(' ');
    onComplete({
      displayName,
      age: parseInt(age, 10),
      gender: gender!,
      interests,
      city: city || undefined,
      locationAllowed: loc,
    });
  };

  const handleLocationAllow = () => {
    finalize(true);
  };

  /* ── Layout ─────────────────────────────────────────────────── */
  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(160deg, #0c0016 0%, #140026 50%, #1e0038 100%)',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '52px 28px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {/* Logo */}
        <div style={{
          width: 56, height: 56, borderRadius: 18,
          background: 'linear-gradient(135deg, #ff2d78, #9b27af)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 12px 32px rgba(233,30,140,0.5)',
          marginBottom: 20,
        }}>
          <Flame size={28} color="#fff" fill="rgba(255,255,255,0.75)" />
        </div>

        <h1 style={{
          fontSize: '1.55rem', fontWeight: 900, color: '#fff',
          margin: '0 0 6px', letterSpacing: '-0.02em', textAlign: 'center',
        }}>
          {step === 0 ? 'Profili Oluştur' :
           step === 1 ? 'Yaş Doğrulama' :
           step === 2 ? 'Seni Tanıyalım' :
           step === 3 ? 'İlgi Alanların' :
                        'Konum Ayarı'}
        </h1>
        <p style={{ color: 'rgba(255,255,255,0.38)', fontSize: '0.82rem', margin: 0, textAlign: 'center' }}>
          {step === 0 ? "Privora'ya hoş geldin! Adını girerek başla." :
           step === 1 ? 'Profilini kişiselleştirmek için bilgilerini gir' :
           step === 2 ? 'Sana özel içerikler sunabilelim' :
           step === 3 ? 'Hangi içerikler seni heyecanlandırıyor?' :
                        'Yakınındaki içerikleri bul'}
        </p>
      </div>

      {/* Progress bar */}
      <div style={{ display: 'flex', gap: 5, padding: '0 28px', marginBottom: 32 }}>
        {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
          <motion.div key={i}
            animate={{
              background: i < step
                ? 'linear-gradient(90deg,#ff2d78,#9b27af)'
                : i === step
                  ? 'rgba(255,45,120,0.7)'
                  : 'rgba(255,255,255,0.08)',
            }}
            transition={{ duration: 0.4 }}
            style={{ flex: 1, height: 4, borderRadius: 4 }}
          />
        ))}
      </div>

      {/* Step content */}
      <div style={{ flex: 1, padding: '0 28px', overflow: 'hidden', position: 'relative' }}>
        <AnimatePresence mode="wait">

          {/* ── STEP 0: Name ── */}
          {step === 0 && (
            <motion.div key="name" variants={slideVariants} initial="enter" animate="center" exit="exit"
              style={{ position: 'absolute', inset: 0, padding: '0 0 24px' }}>

              <StepIcon icon={<User size={24} color="#ff2d78" />} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 8 }}>
                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: 7, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    Adınız *
                  </label>
                  <input
                    type="text"
                    placeholder="örn: Ayşe"
                    value={firstName}
                    onChange={e => { setFirstName(e.target.value); setNameError(''); }}
                    autoFocus
                    style={{
                      ...inputStyle,
                      borderColor: nameError ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.12)',
                    }}
                    onKeyDown={e => e.key === 'Enter' && handleNameNext()}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: 7, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    Soyadınız
                  </label>
                  <input
                    type="text"
                    placeholder="örn: Yılmaz"
                    value={lastName}
                    onChange={e => setLastName(e.target.value)}
                    style={inputStyle}
                    onKeyDown={e => e.key === 'Enter' && handleNameNext()}
                  />
                </div>
              </div>

              <AnimatePresence>
                {nameError && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    style={{
                      padding: '12px 16px', borderRadius: 12, marginBottom: 12,
                      background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)',
                      color: '#fca5a5', fontSize: '0.82rem', fontWeight: 600,
                    }}>
                    ⚠️ {nameError}
                  </motion.div>
                )}
              </AnimatePresence>

              <button onClick={handleNameNext} style={{ ...nextBtnStyle, marginTop: 20 }}>
                Devam Et <ChevronRight size={18} />
              </button>
            </motion.div>
          )}

          {/* ── STEP 1: Age ── */}
          {step === 1 && (
            <motion.div key="age" variants={slideVariants} initial="enter" animate="center" exit="exit"
              style={{ position: 'absolute', inset: 0, padding: '0 0 24px' }}>

              <StepIcon icon={<Shield size={24} color="#f59e0b" />} color="#f59e0b" />

              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.875rem', lineHeight: 1.7, marginBottom: 24 }}>
                Privora yalnızca <strong style={{ color: '#fff' }}>18 yaş ve üzeri</strong> kullanıcılara açıktır.
                Güvenli bir platform sunmak için yaş doğrulaması zorunludur.
              </p>

              <label style={{ display: 'block', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600, marginBottom: 7, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Yaşınız
              </label>
              <input
                type="number"
                placeholder="örn: 24"
                value={age}
                onChange={e => { setAge(e.target.value); setAgeError(''); }}
                min={1} max={99}
                autoFocus
                style={{
                  ...inputStyle,
                  fontSize: '2rem', fontWeight: 800, textAlign: 'center',
                  borderColor: ageError ? 'rgba(239,68,68,0.6)' : 'rgba(255,255,255,0.12)',
                }}
                onKeyDown={e => e.key === 'Enter' && handleAgeNext()}
              />

              <AnimatePresence>
                {ageError && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    style={{
                      marginTop: 12, padding: '12px 16px', borderRadius: 12,
                      background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)',
                      color: '#fca5a5', fontSize: '0.82rem', fontWeight: 600,
                    }}>
                    ⚠️ {ageError}
                  </motion.div>
                )}
              </AnimatePresence>

              <button onClick={handleAgeNext} style={{ ...nextBtnStyle, marginTop: 24 }}>
                Devam Et <ChevronRight size={18} />
              </button>

              <button onClick={() => setStep(0)} style={{
                width: '100%', background: 'transparent', border: 'none',
                color: 'rgba(255,255,255,0.28)', fontSize: '0.8rem',
                padding: '14px', cursor: 'pointer', marginTop: 6, fontWeight: 600,
              }}>
                ← Geri
              </button>
            </motion.div>
          )}

          {/* ── STEP 2: Gender ── */}
          {step === 2 && (
            <motion.div key="gender" variants={slideVariants} initial="enter" animate="center" exit="exit"
              style={{ position: 'absolute', inset: 0, padding: '0 0 24px' }}>

              <StepIcon icon={<Sparkles size={24} color="#a78bfa" />} color="#a78bfa" />

              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem', marginBottom: 24, lineHeight: 1.6 }}>
                Seni en iyi içerikle eşleştirmek için kullanılır.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { id: 'male',   label: 'Erkek',  emoji: '👨', sub: 'Bay' },
                  { id: 'female', label: 'Kadın',  emoji: '👩', sub: 'Bayan' },
                  { id: 'other',  label: 'Diğer',  emoji: '🌈', sub: 'Belirtmek istemiyorum' },
                ].map(g => {
                  const sel = gender === g.id;
                  return (
                    <motion.button key={g.id} whileTap={{ scale: 0.97 }}
                      onClick={() => setGender(g.id as any)}
                      style={{
                        width: '100%', display: 'flex', alignItems: 'center', gap: 16,
                        padding: '16px 20px', borderRadius: 18, cursor: 'pointer',
                        background: sel ? 'rgba(255,45,120,0.14)' : 'rgba(255,255,255,0.04)',
                        border: `1.5px solid ${sel ? '#ff2d78' : 'rgba(255,255,255,0.09)'}`,
                        transition: 'all 0.2s', boxSizing: 'border-box',
                        boxShadow: sel ? '0 4px 20px rgba(255,45,120,0.2)' : 'none',
                      }}>
                      <span style={{ fontSize: '1.75rem' }}>{g.emoji}</span>
                      <div style={{ textAlign: 'left' }}>
                        <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>{g.label}</div>
                        <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>{g.sub}</div>
                      </div>
                      {sel && (
                        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                          style={{ marginLeft: 'auto', width: 26, height: 26, borderRadius: '50%',
                            background: '#ff2d78', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Check size={15} color="#fff" />
                        </motion.div>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {gender && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <button onClick={() => setStep(3)} style={{ ...nextBtnStyle, marginTop: 24 }}>
                    Devam Et <ChevronRight size={18} />
                  </button>
                </motion.div>
              )}

              <button onClick={() => setStep(1)} style={{
                width: '100%', background: 'transparent', border: 'none',
                color: 'rgba(255,255,255,0.28)', fontSize: '0.8rem',
                padding: '14px', cursor: 'pointer', marginTop: 6, fontWeight: 600,
              }}>
                ← Geri
              </button>
            </motion.div>
          )}

          {/* ── STEP 3: Interests ── */}
          {step === 3 && (
            <motion.div key="interests" variants={slideVariants} initial="enter" animate="center" exit="exit"
              style={{ position: 'absolute', inset: 0, padding: '0 0 24px', overflowY: 'auto' }}>

              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.85rem', marginBottom: 20, lineHeight: 1.6 }}>
                En az 1 seçin — {interests.length > 0 && <span style={{ color: '#ff2d78', fontWeight: 700 }}>{interests.length} seçildi ✓</span>}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9, marginBottom: 24 }}>
                {INTERESTS.map(it => {
                  const sel = interests.includes(it.id);
                  return (
                    <motion.button key={it.id} whileTap={{ scale: 0.93 }}
                      onClick={() => toggleInterest(it.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '10px 16px', borderRadius: 50, cursor: 'pointer',
                        background: sel ? 'linear-gradient(135deg,#ff2d78,#9b27af)' : 'rgba(255,255,255,0.06)',
                        border: `1.5px solid ${sel ? 'transparent' : 'rgba(255,255,255,0.1)'}`,
                        color: '#fff', fontWeight: 600, fontSize: '0.83rem',
                        boxShadow: sel ? '0 4px 16px rgba(255,45,120,0.4)' : 'none',
                        transition: 'all 0.18s',
                      }}>
                      <span>{it.emoji}</span>
                      <span>{it.label}</span>
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence>
                {interests.length >= 1 && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <button onClick={() => setStep(4)} style={nextBtnStyle}>
                      Devam Et <ChevronRight size={18} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <button onClick={() => setStep(2)} style={{
                width: '100%', background: 'transparent', border: 'none',
                color: 'rgba(255,255,255,0.28)', fontSize: '0.8rem',
                padding: '14px', cursor: 'pointer', marginTop: 8, fontWeight: 600,
              }}>
                ← Geri
              </button>
            </motion.div>
          )}

          {/* ── STEP 4: Location ── */}
          {step === 4 && (
            <motion.div key="location" variants={slideVariants} initial="enter" animate="center" exit="exit"
              style={{ position: 'absolute', inset: 0, padding: '0 0 24px', overflowY: 'auto' }}>

              <StepIcon icon={<MapPin size={24} color="#34d399" />} color="#34d399" />

              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.875rem', marginBottom: 20, lineHeight: 1.7 }}>
                Bulunduğun şehre yakın içerikleri öne çıkaralım. <span style={{ color: 'rgba(255,255,255,0.3)' }}>İsteğe bağlı.</span>
              </p>

              {city ? (
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  background: 'rgba(52,211,153,0.12)', border: '1.5px solid rgba(52,211,153,0.4)',
                  borderRadius: 16, padding: '14px 18px', marginBottom: 16,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={16} color="#34d399" />
                    <span style={{ fontWeight: 800, fontSize: '1rem', color: '#fff' }}>{city}</span>
                  </div>
                  <button onClick={() => setCity('')} style={{
                    background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 8,
                    padding: '4px 12px', color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem',
                    cursor: 'pointer', fontWeight: 600,
                  }}>
                    Değiştir
                  </button>
                </div>
              ) : (
                <>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    background: 'rgba(255,255,255,0.06)', border: '1.5px solid rgba(255,255,255,0.1)',
                    borderRadius: 14, padding: '12px 16px', marginBottom: 8,
                  }}>
                    <Search size={15} color="rgba(255,255,255,0.35)" />
                    <input
                      type="text"
                      placeholder="Şehir ara..."
                      value={citySearch}
                      onChange={e => setCitySearch(e.target.value)}
                      style={{
                        flex: 1, background: 'transparent', border: 'none',
                        color: '#fff', fontSize: '0.9rem', outline: 'none',
                      }}
                    />
                    {citySearch && (
                      <button onClick={() => setCitySearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', lineHeight: 1 }}>✕</button>
                    )}
                  </div>

                  <div style={{
                    maxHeight: 200, overflowY: 'auto',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: 14, marginBottom: 16,
                    scrollbarWidth: 'none',
                  }}>
                    {filteredCities.length === 0 ? (
                      <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem' }}>
                        Sonuç bulunamadı
                      </div>
                    ) : filteredCities.map((c, i) => (
                      <button key={c} onClick={() => { setCity(c); setCitySearch(''); }}
                        style={{
                          width: '100%', display: 'flex', alignItems: 'center', gap: 10,
                          padding: '12px 16px', cursor: 'pointer', textAlign: 'left',
                          background: city === c ? 'rgba(255,45,120,0.1)' : 'transparent',
                          border: 'none',
                          borderBottom: i < filteredCities.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                          boxSizing: 'border-box',
                        }}>
                        <MapPin size={13} color={city === c ? '#ff2d78' : 'rgba(255,255,255,0.22)'} />
                        <span style={{ fontSize: '0.88rem', fontWeight: city === c ? 700 : 500, color: city === c ? '#fff' : 'rgba(255,255,255,0.7)' }}>
                          {c}
                        </span>
                        {city === c && <Check size={13} color="#ff2d78" style={{ marginLeft: 'auto' }} />}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <button onClick={handleLocationAllow} style={nextBtnStyle}>
                <MapPin size={16} /> {city ? `${city} ile Devam Et` : 'Devam Et'}
              </button>
              <button onClick={() => finalize(false)} style={{
                width: '100%', background: 'transparent', border: 'none',
                color: 'rgba(255,255,255,0.3)', fontSize: '0.82rem',
                padding: '14px', cursor: 'pointer', marginTop: 6, fontWeight: 600,
              }}>
                Atla, devam et →
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
