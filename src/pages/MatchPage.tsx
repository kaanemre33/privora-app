import React, {
  useState, useRef, useCallback, useImperativeHandle, forwardRef, useEffect, useMemo,
} from 'react';
import {
  motion, useMotionValue, useTransform, useAnimation,
  AnimatePresence,
} from 'framer-motion';
import { Heart, X, Star, MessageCircle, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { CREATORS, Creator } from '@/data/creators';
import { useAuth } from '@/hooks/use-auth';
import { getMatchGallery } from '@/data/creatorImages';

interface Props {
  onSelectCreator: (creator: Creator) => void;
  onOpenMessages: (creatorId?: string) => void;
}

/* ── localStorage helpers ── */
const MATCH_KEY = (u: string) => `privora_matches_${u}`;
const LIKES_KEY = (u: string) => `privora_likes_${u}`;
const PREF_KEY  = (u: string) => `privora_matchpref_${u}`;
const get = (k: string): string[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const push = (k: string, v: string) => { const a = get(k); if (!a.includes(v)) { a.push(v); localStorage.setItem(k, JSON.stringify(a)); } };

/* ── How many recent swipes to exclude before recycling ── */
const RECENT_WINDOW = 25;

/* ── Match preferences ── */
interface MatchPrefs {
  genderPref: 'female' | 'male' | 'both';
  ageMin: number;
  ageMax: number;
  cityFilter: string;
}
const DEFAULT_PREFS: MatchPrefs = { genderPref: 'female', ageMin: 18, ageMax: 80, cityFilter: '' };

function loadPrefs(username: string): MatchPrefs {
  try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREF_KEY(username)) || '{}') }; }
  catch { return { ...DEFAULT_PREFS }; }
}

function applyFilters(creators: Creator[], prefs: MatchPrefs): Creator[] {
  return creators.filter(c => {
    if (prefs.genderPref !== 'both' && c.gender !== prefs.genderPref) return false;
    if (c.age < prefs.ageMin || c.age > prefs.ageMax) return false;
    if (prefs.cityFilter && c.city !== prefs.cityFilter) return false;
    return true;
  });
}

/* ── Deterministic shuffle (Fisher-Yates with seed) ── */
function shuffleWithSalt<T>(arr: T[], salt: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(((Math.sin(i * 127.1 + salt * 311.7) * 0.5 + 0.5)) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── Build infinite pool: fresh creators first, recycled ones at the end ── */
function buildPool(filtered: Creator[], recentIds: string[], salt: number): Creator[] {
  const fresh   = filtered.filter(c => !recentIds.includes(c.id));
  const stale   = filtered.filter(c => recentIds.includes(c.id));
  // Use a slightly different salt for stale so ordering differs
  return [
    ...shuffleWithSalt(fresh, salt),
    ...shuffleWithSalt(stale, salt + 1),
  ];
}

const ALL_CITIES = [
  'İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya', 'Adana', 'Konya',
  'Kayseri', 'Eskişehir', 'Trabzon', 'Mersin', 'Gaziantep', 'Bodrum',
  'Muğla', 'Alanya', 'Çeşme', 'Sapanca', 'Edirne', 'Balıkesir', 'Malatya',
  'Samsun', 'Diyarbakır', 'Denizli', 'Şanlıurfa', 'Manisa',
];

function willMatch(creatorId: string) {
  const n = parseInt(creatorId.replace('creator_', ''), 10) || 1;
  // ~20% match rate — deterministic, pseudo-random feel (prime scatter)
  // Never matches creator_8 (Naz Demir) to avoid that specific stuck-card bug
  if (n === 8) return false;
  return (n * 7) % 10 < 2;
}

interface SwipeCardHandle {
  flyOff: (dir: 'left' | 'right') => Promise<void>;
}

/* ══════════════════════════════════════════════════════════════════════════ */
export function MatchPage({ onSelectCreator, onOpenMessages }: Props) {
  const { currentUser } = useAuth();
  const username = currentUser?.username ?? '';

  /* Unique per page-load — drives shuffle variety each session */
  const sessionSalt = useRef(Math.floor(Math.random() * 999999)).current;

  const [prefs, setPrefs] = useState<MatchPrefs>(() => loadPrefs(username));
  const [showFilter, setShowFilter] = useState(false);

  /* ── All creators matching current filter (no seen exclusion) ── */
  const allFiltered = useMemo(() => applyFilters(CREATORS, prefs), [prefs]);

  /* ── Session-only FIFO window of recently shown IDs (ref for sync access) ── */
  const recentRef = useRef<string[]>([]);

  /* ── Shuffled pool + cursor ── */
  const [pool, setPool] = useState<Creator[]>(() =>
    buildPool(applyFilters(CREATORS, loadPrefs(username)), [], sessionSalt)
  );
  const [cursor, setCursor] = useState(0);
  const [swipeSeq, setSwipeSeq] = useState(0);

  /* Top 3 visible cards (derived) */
  const topCards = pool.slice(cursor, cursor + 3);

  /* ── Stats (from localStorage) ── */
  const [matchedCreator, setMatchedCreator] = useState<Creator | null>(null);
  const [lastAction, setLastAction] = useState<'like' | 'pass' | null>(null);
  const [likeCount, setLikeCount] = useState(() => get(LIKES_KEY(username)).length);
  const [matchCount, setMatchCount] = useState(() => get(MATCH_KEY(username)).length);

  const topCardRef = useRef<SwipeCardHandle>(null);

  /* ── Rebuild pool when prefs change ── */
  const savePrefs = useCallback((newPrefs: MatchPrefs) => {
    setPrefs(newPrefs);
    localStorage.setItem(PREF_KEY(username), JSON.stringify(newPrefs));
    const newFiltered = applyFilters(CREATORS, newPrefs);
    const newPool = buildPool(newFiltered, recentRef.current, sessionSalt + 1);
    setPool(newPool);
    setCursor(0);
    setShowFilter(false);
  }, [username, sessionSalt]);

  /* ── Handle a swipe ── */
  const removeCard = useCallback((creator: Creator, direction: 'right' | 'left') => {
    /* 1. Track recent (FIFO, max RECENT_WINDOW) */
    const nextRecent = [...recentRef.current.filter(id => id !== creator.id), creator.id]
      .slice(-RECENT_WINDOW);
    recentRef.current = nextRecent;

    /* 2. Update UI indicators */
    setLastAction(direction === 'right' ? 'like' : 'pass');
    setSwipeSeq(n => n + 1);

    /* 3. Like / match logic */
    if (direction === 'right') {
      push(LIKES_KEY(username), creator.id);
      setLikeCount(n => n + 1);
      if (willMatch(creator.id)) {
        push(MATCH_KEY(username), creator.id);
        setMatchCount(n => n + 1);
        setTimeout(() => setMatchedCreator(creator), 200);
      }
    }

    /* 4. Advance cursor; rebuild pool when within 5 of the end */
    setCursor(prev => {
      const next = prev + 1;
      const remaining = pool.length - next;
      if (remaining <= 5) {
        /* Rebuild: fresh first, then recently seen */
        const newPool = buildPool(allFiltered, nextRecent, sessionSalt + next);
        /* Schedule state updates outside this callback */
        setTimeout(() => {
          setPool(newPool);
          setCursor(0);
        }, 0);
        return prev; // cursor reset will happen after setPool
      }
      return next;
    });
  }, [username, pool.length, allFiltered, sessionSalt]);

  /* ── Button-triggered swipe ── */
  const pressSwipe = useCallback(async (dir: 'left' | 'right') => {
    if (!topCardRef.current || topCards.length === 0) return;
    await topCardRef.current.flyOff(dir);
  }, [topCards.length]);

  /* ── Reset (clear recent, rebuild from scratch) ── */
  const handleReset = () => {
    recentRef.current = [];
    setPool(buildPool(allFiltered, [], sessionSalt + Date.now()));
    setCursor(0);
    setLikeCount(0);
    setMatchCount(0);
    setLastAction(null);
  };

  /* ── No creators match filter at all ── */
  const noCreatorsForFilter = allFiltered.length === 0;

  return (
    <div style={{
      height: 'calc(100svh - 62px)', background: 'transparent',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* ── Header ── */}
      <div style={{
        padding: '18px 20px 0',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <h2 style={{ fontWeight: 900, fontSize: '1.6rem', color: '#1C1A2E', margin: 0, letterSpacing: '-0.03em', fontFamily: 'var(--font-display)' }}>
            Keşfet 💘
          </h2>
          {matchCount > 0 ? (
            <button
              onClick={() => onOpenMessages()}
              style={{
                background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                fontSize: '0.72rem', color: '#E91E8C', fontWeight: 700,
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              💘 {matchCount} eşleşme · mesajlara git →
            </button>
          ) : likeCount > 0 ? (
            <span style={{ fontSize: '0.72rem', color: '#9898B0', fontWeight: 600 }}>
              {likeCount} beğeni
            </span>
          ) : null}
        </div>
        <button
          onClick={() => setShowFilter(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: '#FFFFFF', border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: 20, padding: '8px 16px', color: '#1C1A2E', cursor: 'pointer',
            fontSize: '0.82rem', fontWeight: 600,
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          }}
        >
          <SlidersHorizontal size={14} color="#E91E8C" />
          Filtrele
          {(prefs.genderPref !== 'female' || prefs.cityFilter || prefs.ageMin > 18 || prefs.ageMax < 80) && (
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#E91E8C', flexShrink: 0 }} />
          )}
        </button>
      </div>

      {/* ── Geçmiş Eşleşmeler Şeridi ── */}
      {matchCount > 0 && (() => {
        const matchedIds = get(MATCH_KEY(username));
        const matchedCreators = CREATORS.filter(c => matchedIds.includes(c.id)).slice(0, 12);
        if (!matchedCreators.length) return null;
        return (
          <div style={{ padding: '10px 20px 0', flexShrink: 0 }}>
            <div style={{
              display: 'flex', gap: 12, overflowX: 'auto',
              paddingBottom: 4,
              scrollbarWidth: 'none',
              msOverflowStyle: 'none' as React.CSSProperties['msOverflowStyle'],
            }}>
              {matchedCreators.map(c => (
                <button
                  key={c.id}
                  onClick={() => onOpenMessages(c.id)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                    background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0,
                    padding: 0,
                  }}
                >
                  <div style={{
                    width: 52, height: 52, borderRadius: '50%', overflow: 'hidden',
                    border: '2.5px solid #E91E8C',
                    boxShadow: '0 0 0 2px rgba(233,30,140,0.15)',
                  }}>
                    <img src={c.avatar} alt={c.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={e => { (e.target as HTMLImageElement).src = `https://picsum.photos/seed/${c.username}/100/100`; }}
                    />
                  </div>
                  <span style={{ fontSize: '0.6rem', color: '#9898B0', fontWeight: 600, maxWidth: 54, textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {c.name.split(' ')[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Active filter chips ── */}
      {(prefs.cityFilter || prefs.ageMin > 18 || prefs.ageMax < 80) && (
        <div style={{ padding: '8px 20px 0', display: 'flex', gap: 6, flexWrap: 'wrap', flexShrink: 0 }}>
          {prefs.genderPref !== 'both' && (
            <span style={{ background: 'rgba(233,30,140,0.08)', border: '1px solid rgba(233,30,140,0.2)', borderRadius: 20, padding: '3px 10px', fontSize: '0.72rem', color: '#E91E8C', fontWeight: 600 }}>
              {prefs.genderPref === 'female' ? '♀ Kadın' : '♂ Erkek'}
            </span>
          )}
          {(prefs.ageMin > 18 || prefs.ageMax < 80) && (
            <span style={{ background: 'rgba(155,39,175,0.08)', border: '1px solid rgba(155,39,175,0.2)', borderRadius: 20, padding: '3px 10px', fontSize: '0.72rem', color: '#9B27AF', fontWeight: 600 }}>
              {prefs.ageMin}-{prefs.ageMax} yaş
            </span>
          )}
          {prefs.cityFilter && (
            <span style={{ background: 'rgba(155,39,175,0.08)', border: '1px solid rgba(155,39,175,0.2)', borderRadius: 20, padding: '3px 10px', fontSize: '0.72rem', color: '#9B27AF', fontWeight: 600 }}>
              📍 {prefs.cityFilter}
            </span>
          )}
        </div>
      )}

      {/* ── Last action flash ── */}
      <div style={{ height: 28, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 6 }}>
        <AnimatePresence mode="wait">
          {lastAction && (
            <motion.div key={swipeSeq}
              initial={{ opacity: 0, y: -8, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.8 }}
              transition={{ duration: 0.22 }}
            >
              <span style={{
                fontSize: '0.78rem', fontWeight: 800,
                color: lastAction === 'like' ? '#22c55e' : '#ef4444',
                background: lastAction === 'like' ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
                borderRadius: 20, padding: '4px 14px',
                border: `1px solid ${lastAction === 'like' ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
              }}>
                {lastAction === 'like' ? '💚 Beğenildi!' : '❌ Geçildi'}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Card Stack ── */}
      <div style={{
        flex: 1, position: 'relative',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '8px 20px 0',
        minHeight: 0,
      }}>
        {noCreatorsForFilter ? (
          <EmptyState onReset={handleReset} matchCount={matchCount} onMessages={onOpenMessages} />
        ) : (
          topCards.slice(0, 3).reverse().map((creator, revI) => {
            const visibleCount = Math.min(topCards.length, 3);
            const stackIdx = visibleCount - 1 - revI;
            const isTop = stackIdx === visibleCount - 1;
            return (
              <SwipeCard
                key={`${creator.id}_${swipeSeq + stackIdx}`}
                ref={isTop ? topCardRef : undefined}
                creator={creator}
                isTop={isTop}
                stackIdx={stackIdx}
                totalVisible={visibleCount}
                onRemove={removeCard}
                onSelectCreator={onSelectCreator}
              />
            );
          })
        )}
      </div>

      {/* ── Action buttons ── */}
      {!noCreatorsForFilter && (
        <div style={{
          display: 'flex', justifyContent: 'center', alignItems: 'center',
          gap: 24, padding: '16px 0 24px', flexShrink: 0,
        }}>
          <ActionBtn onClick={() => pressSwipe('left')} size={62} bg="rgba(239,68,68,0.1)" border="rgba(239,68,68,0.35)" shadow="rgba(239,68,68,0.3)">
            <X size={28} color="#ef4444" strokeWidth={2.5} />
          </ActionBtn>
          <ActionBtn onClick={() => pressSwipe('right')} size={48} bg="rgba(245,158,11,0.1)" border="rgba(245,158,11,0.35)" shadow="rgba(245,158,11,0.25)">
            <Star size={22} color="#f59e0b" strokeWidth={2.5} />
          </ActionBtn>
          <ActionBtn onClick={() => pressSwipe('right')} size={62} bg="rgba(233,30,140,0.1)" border="rgba(233,30,140,0.35)" shadow="rgba(233,30,140,0.4)">
            <Heart size={28} color="#e91e8c" fill="#e91e8c" />
          </ActionBtn>
        </div>
      )}

      {/* ── Match Modal ── */}
      <AnimatePresence>
        {matchedCreator && (
          <MatchModal
            creator={matchedCreator}
            onClose={() => setMatchedCreator(null)}
            onMessage={() => { setMatchedCreator(null); onOpenMessages(matchedCreator.id); }}
            onProfile={() => { setMatchedCreator(null); onSelectCreator(matchedCreator); }}
          />
        )}
      </AnimatePresence>

      {/* ── Filter Panel ── */}
      <AnimatePresence>
        {showFilter && (
          <FilterPanel
            prefs={prefs}
            onSave={savePrefs}
            onClose={() => setShowFilter(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   FilterPanel
══════════════════════════════════════════════════════════════════════════ */
function FilterPanel({ prefs, onSave, onClose }: {
  prefs: MatchPrefs;
  onSave: (p: MatchPrefs) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<MatchPrefs>({ ...prefs });

  const previewCount = applyFilters(CREATORS, draft).length;

  const pill = (label: string, active: boolean, onClick: () => void) => (
    <button onClick={onClick} style={{
      padding: '8px 18px', borderRadius: 22, fontWeight: 700, fontSize: '0.85rem',
      border: active ? '2px solid #E91E8C' : '2px solid rgba(0,0,0,0.1)',
      background: active ? 'rgba(233,30,140,0.1)' : '#F5F0EC',
      color: active ? '#E91E8C' : '#6B6B80',
      cursor: 'pointer', transition: 'all 0.18s',
    }}>{label}</button>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        onClick={e => e.stopPropagation()}
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          background: '#FFFFFF',
          borderRadius: '24px 24px 0 0',
          border: '1px solid rgba(0,0,0,0.06)',
          boxShadow: '0 -8px 40px rgba(0,0,0,0.12)',
          padding: '0 0 40px',
          maxHeight: '88svh', overflowY: 'auto',
        }}
      >
        {/* Handle */}
        <div style={{ display: 'flex', justifyContent: 'center', padding: '14px 0 4px' }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: 'rgba(0,0,0,0.1)' }} />
        </div>

        {/* Title */}
        <div style={{ padding: '10px 22px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: 0, color: '#1C1A2E', fontWeight: 900, fontSize: '1.2rem' }}>Filtrele</h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#9898B0', cursor: 'pointer', fontSize: '1.3rem', lineHeight: 1 }}>✕</button>
        </div>

        <div style={{ padding: '0 22px', display: 'flex', flexDirection: 'column', gap: 28 }}>

          {/* ── Cinsiyet ── */}
          <div>
            <label style={{ display: 'block', color: '#9898B0', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>
              Cinsiyet Tercihi
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              {pill('♀ Kadın', draft.genderPref === 'female', () => setDraft(d => ({ ...d, genderPref: 'female' })))}
              {pill('♂ Erkek', draft.genderPref === 'male', () => setDraft(d => ({ ...d, genderPref: 'male' })))}
              {pill('🔀 Hepsi', draft.genderPref === 'both', () => setDraft(d => ({ ...d, genderPref: 'both' })))}
            </div>
          </div>

          {/* ── Yaş aralığı ── */}
          <div>
            <label style={{ display: 'block', color: '#9898B0', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>
              Yaş Aralığı: <span style={{ color: '#E91E8C' }}>{draft.ageMin} – {draft.ageMax}</span>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: '#9898B0', fontSize: '0.8rem', width: 36 }}>Min</span>
                <input
                  type="range" min={18} max={draft.ageMax - 1} value={draft.ageMin}
                  onChange={e => setDraft(d => ({ ...d, ageMin: +e.target.value }))}
                  style={{ flex: 1, accentColor: '#e91e8c' }}
                />
                <span style={{ color: '#E91E8C', fontWeight: 700, width: 28, textAlign: 'right' }}>{draft.ageMin}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ color: '#9898B0', fontSize: '0.8rem', width: 36 }}>Max</span>
                <input
                  type="range" min={draft.ageMin + 1} max={80} value={draft.ageMax}
                  onChange={e => setDraft(d => ({ ...d, ageMax: +e.target.value }))}
                  style={{ flex: 1, accentColor: '#E91E8C' }}
                />
                <span style={{ color: '#E91E8C', fontWeight: 700, width: 28, textAlign: 'right' }}>{draft.ageMax}</span>
              </div>
            </div>
          </div>

          {/* ── Şehir ── */}
          <div>
            <label style={{ display: 'block', color: '#9898B0', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 12 }}>
              Şehir
            </label>
            <div style={{ position: 'relative' }}>
              <select
                value={draft.cityFilter}
                onChange={e => setDraft(d => ({ ...d, cityFilter: e.target.value }))}
                style={{
                  width: '100%', padding: '12px 40px 12px 14px',
                  background: '#F5F0EC',
                  border: '1px solid rgba(0,0,0,0.1)',
                  borderRadius: 12, color: draft.cityFilter ? '#1C1A2E' : '#9898B0',
                  fontSize: '0.9rem', appearance: 'none', cursor: 'pointer',
                }}
              >
                <option value="">Tüm şehirler</option>
                {ALL_CITIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown size={16} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#9898B0', pointerEvents: 'none' }} />
            </div>
          </div>

          {/* ── Preview count ── */}
          <p style={{ textAlign: 'center', color: '#9898B0', fontSize: '0.82rem', margin: 0 }}>
            <span style={{ color: '#E91E8C', fontWeight: 800 }}>{previewCount}</span> kişi filtreyle eşleşiyor
          </p>

          {/* ── Buttons ── */}
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              onClick={() => { setDraft({ ...DEFAULT_PREFS }); }}
              style={{
                flex: 1, padding: '14px', borderRadius: 14,
                background: '#F5F0EC', border: '1px solid rgba(0,0,0,0.1)',
                color: '#6B6B80', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer',
              }}
            >
              Sıfırla
            </button>
            <button
              onClick={() => onSave(draft)}
              style={{
                flex: 2, padding: '14px', borderRadius: 14,
                background: 'linear-gradient(135deg, #e91e8c, #7c3aed)',
                border: 'none', color: '#fff', fontSize: '0.95rem', fontWeight: 800,
                cursor: 'pointer', boxShadow: '0 6px 24px rgba(233,30,140,0.4)',
              }}
            >
              Uygula ({previewCount} kişi)
            </button>
          </div>

        </div>
      </motion.div>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   SwipeCard
══════════════════════════════════════════════════════════════════════════ */
const SwipeCard = forwardRef<SwipeCardHandle, {
  creator: Creator;
  isTop: boolean;
  stackIdx: number;
  totalVisible: number;
  onRemove: (c: Creator, dir: 'left' | 'right') => void;
  onSelectCreator: (c: Creator) => void;
}>(function SwipeCard({ creator, isTop, stackIdx, totalVisible, onRemove, onSelectCreator }, ref) {
  const controls = useAnimation();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-30, 0, 30]);
  const likeStamp = useTransform(x, [15, 70], [0, 1]);
  const passStamp = useTransform(x, [-70, -15], [1, 0]);
  const [imgErr, setImgErr] = useState(false);
  const flyingRef = useRef(false); // prevents double-swipe race condition

  /* ── Photo gallery ── */
  const [photoIdx, setPhotoIdx] = useState(0);
  const photos = useMemo(() => {
    const idx = parseInt(creator.id.replace('creator_', ''), 10) || 1;
    const gender = (creator as any).gender === 'male' ? 'male' : 'female';
    return getMatchGallery(creator.username, idx, gender);
  }, [creator.id, creator.username]);

  // Reset photo index when card changes
  useEffect(() => { setPhotoIdx(0); }, [creator.id]);

  // Preload next photo
  useEffect(() => {
    if (photos.length < 2) return;
    const next = photos[(photoIdx + 1) % photos.length];
    const img = new Image();
    img.src = next;
  }, [photoIdx, photos]);

  // Pointer tracking for tap-to-browse
  const pDownX = useRef(0);
  const pDownY = useRef(0);
  const cardDivRef = useRef<HTMLDivElement>(null);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    pDownX.current = e.clientX;
    pDownY.current = e.clientY;
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (!isTop || flyingRef.current) return;
    const dx = Math.abs(e.clientX - pDownX.current);
    const dy = Math.abs(e.clientY - pDownY.current);
    if (dx > 14 || dy > 14) return; // it was a swipe, not a tap
    const rect = cardDivRef.current?.getBoundingClientRect();
    if (!rect) return;
    const tapY = e.clientY - rect.top;
    if (tapY > rect.height * 0.72) return; // bottom area → profile button handles it
    const tapX = e.clientX - rect.left;
    if (tapX < rect.width * 0.35) {
      setPhotoIdx(p => (p - 1 + photos.length) % photos.length);
    } else {
      setPhotoIdx(p => (p + 1) % photos.length);
    }
  }, [isTop, photos.length]);

  /* Target position for background cards */
  const depth = totalVisible - 1 - stackIdx; // 0=top, 1=second, 2=third
  const targetScale = 1 - depth * 0.045;
  const targetY     = depth * 14;
  const targetRotBg = depth === 1 ? 3 : depth === 2 ? -4 : 0;

  /* Animate into view on mount / when becoming top */
  useEffect(() => {
    if (isTop) {
      x.set(0); // reset position before animating in
      controls.start({
        scale: 1, opacity: 1, y: 0, rotate: 0,
        transition: { type: 'spring', stiffness: 240, damping: 22 },
      });
    }
  }, [isTop, controls, x]);

  /* ── Fly-off ── */
  const flyOff = useCallback(async (dir: 'left' | 'right') => {
    if (flyingRef.current) return; // already animating
    flyingRef.current = true;
    await controls.start({
      x: dir === 'right' ? 900 : -900,
      y: -60,
      rotate: dir === 'right' ? 35 : -35,
      opacity: 0,
      transition: { duration: 0.38, ease: [0.32, 0.1, 0.67, 0] },
    });
    onRemove(creator, dir);
  }, [controls, creator, onRemove]);

  useImperativeHandle(ref, () => ({ flyOff }), [flyOff]);

  /* ── Drag end ── */
  const handleDragEnd = useCallback(async (_: unknown, info: { offset: { x: number }; velocity: { x: number } }) => {
    if (flyingRef.current) return; // already animating
    const fast = Math.abs(info.velocity.x) > 350;
    if (info.offset.x > 80 || (info.offset.x > 40 && fast)) {
      await flyOff('right');
    } else if (info.offset.x < -80 || (info.offset.x < -40 && fast)) {
      await flyOff('left');
    } else {
      // Snap back — reset x first then animate via controls
      await controls.start({
        x: 0, rotate: 0,
        transition: { type: 'spring', stiffness: 400, damping: 30 },
      });
      x.set(0);
    }
  }, [flyOff, controls, x]);

  // current photo src: gallery photo, fallback to picsum on error
  const currentSrc = imgErr
    ? `https://picsum.photos/seed/${creator.username}_${photoIdx}/720/1280`
    : (photos[photoIdx] || creator.avatar);

  return (
    <motion.div
      ref={cardDivRef}
      /* Non-top cards use animate object; top card uses controls */
      initial={{ scale: 0.78, opacity: 0, y: 40 }}
      animate={isTop ? controls : { scale: targetScale, y: targetY, rotate: targetRotBg, opacity: 1 }}
      transition={isTop ? undefined : { type: 'spring', stiffness: 260, damping: 24 }}
      {...(isTop ? {
        drag: 'x',
        dragConstraints: { left: 0, right: 0 },
        onDragEnd: handleDragEnd,
        whileDrag: { cursor: 'grabbing', scale: 1.02 },
      } : {})}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{
        position: 'absolute',
        width: 'calc(100% - 40px)',
        maxWidth: 340,
        aspectRatio: '9/18',
        maxHeight: 'calc(100svh - 250px)',
        borderRadius: 28,
        overflow: 'hidden',
        cursor: isTop ? 'grab' : 'default',
        zIndex: isTop ? 20 : stackIdx + 1,
        touchAction: isTop ? 'none' : 'auto',
        willChange: 'transform',
        x: isTop ? x : undefined,
        rotate: isTop ? rotate : undefined,
        boxShadow: isTop
          ? '0 24px 64px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.07)'
          : '0 8px 28px rgba(0,0,0,0.45)',
      }}
    >
      {/* Photo gallery with crossfade */}
      <AnimatePresence mode="sync" initial={false}>
        <motion.img
          key={`${creator.id}_${photoIdx}`}
          src={currentSrc}
          alt={creator.name}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', pointerEvents: 'none', userSelect: 'none' }}
          onError={() => setImgErr(true)}
          draggable={false}
        />
      </AnimatePresence>

      {/* Photo progress bars (only on top card) */}
      {isTop && photos.length > 1 && (
        <div style={{
          position: 'absolute', top: 12, left: 12, right: 12,
          display: 'flex', gap: 4, zIndex: 8, pointerEvents: 'none',
        }}>
          {photos.map((_, i) => (
            <div key={i} style={{
              flex: 1, height: 3, borderRadius: 2,
              background: i === photoIdx ? '#fff' : 'rgba(255,255,255,0.32)',
              boxShadow: i === photoIdx ? '0 0 4px rgba(255,255,255,0.6)' : 'none',
              transition: 'background 0.25s, box-shadow 0.25s',
            }} />
          ))}
        </div>
      )}

      {/* Bottom gradient */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.4) 45%, transparent 75%)',
      }} />

      {/* Stamp labels (top card only) */}
      {isTop && (
        <>
          <motion.div style={{
            position: 'absolute', top: 28, left: 20, opacity: likeStamp,
            background: 'rgba(34,197,94,0.92)', borderRadius: 14, padding: '8px 20px',
            border: '3px solid #22c55e', rotate: '-12deg', transformOrigin: 'left top',
            pointerEvents: 'none',
          }}>
            <span style={{ fontWeight: 900, fontSize: '1.1rem', color: '#fff', letterSpacing: 3 }}>💚 EVET</span>
          </motion.div>

          <motion.div style={{
            position: 'absolute', top: 28, right: 20, opacity: passStamp,
            background: 'rgba(239,68,68,0.92)', borderRadius: 14, padding: '8px 20px',
            border: '3px solid #ef4444', rotate: '12deg', transformOrigin: 'right top',
            pointerEvents: 'none',
          }}>
            <span style={{ fontWeight: 900, fontSize: '1.1rem', color: '#fff', letterSpacing: 3 }}>❌ GEÇ</span>
          </motion.div>
        </>
      )}

      {/* Creator info */}
      <button
        onClick={() => isTop && onSelectCreator(creator)}
        style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          padding: '20px 20px 22px', background: 'none', border: 'none',
          cursor: isTop ? 'pointer' : 'default', textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <span style={{ fontWeight: 900, fontSize: '1.4rem', color: '#fff' }}>{creator.name}</span>
          {(creator as any).age && (
            <span style={{ fontWeight: 700, fontSize: '1.2rem', color: 'rgba(255,255,255,0.65)' }}>{(creator as any).age}</span>
          )}
          {creator.isVerified && (
            <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#1d9bf0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path d="M2 5l2.2 2.2 3.8-3.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          )}
        </div>

        <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.8rem', margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 4 }}>
          📍 {creator.city}
          {creator.isOnline && (
            <span style={{ marginLeft: 8, color: '#22c55e', fontWeight: 700, fontSize: '0.72rem' }}>● Çevrimiçi</span>
          )}
        </p>

        <p style={{
          color: 'rgba(255,255,255,0.78)', fontSize: '0.82rem', margin: '0 0 10px', lineHeight: 1.45,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {creator.bio}
        </p>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Tag>💋 Premium</Tag>
          <Tag>🪙 {creator.monthlyPrice} jeton</Tag>
          {(creator as any).gender === 'female' ? <Tag>♀ Kadın</Tag> : <Tag>♂ Erkek</Tag>}
        </div>
      </button>
    </motion.div>
  );
});

/* ══════════════════════════════════════════════════════════════════════════
   Match Modal
══════════════════════════════════════════════════════════════════════════ */
function MatchModal({ creator, onClose, onMessage, onProfile }: {
  creator: Creator; onClose: () => void; onMessage: () => void; onProfile: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(12px)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        padding: 28,
      }}
    >
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 50% 40%, rgba(233,30,140,0.28) 0%, transparent 60%)',
        pointerEvents: 'none',
      }} />

      <motion.div
        initial={{ scale: 0.6, y: 40, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 18 }}
        style={{ textAlign: 'center', width: '100%', maxWidth: 340 }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: 20 }}>
          <motion.div
            initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
            style={{ width: 80, height: 80, borderRadius: '50%', border: '3px solid #e91e8c', overflow: 'hidden', zIndex: 2 }}
          >
            <img src={creator.avatar} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </motion.div>

          <motion.div
            initial={{ scale: 0 }} animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: 'spring', stiffness: 280, damping: 14 }}
            style={{
              width: 44, height: 44, borderRadius: '50%', zIndex: 4, margin: '0 -10px',
              background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '3px solid #0a0010',
              boxShadow: '0 0 24px rgba(233,30,140,0.9)',
            }}
          >
            <Heart size={20} color="#fff" fill="#fff" />
          </motion.div>

          <motion.div
            initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
            style={{
              width: 80, height: 80, borderRadius: '50%', border: '3px solid #9b27af',
              overflow: 'hidden', zIndex: 2,
              background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: '2rem', fontWeight: 900, color: '#fff' }}>U</span>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <div style={{ fontSize: '2.8rem', marginBottom: 8 }}>🎉</div>
          <h2 style={{ fontWeight: 900, fontSize: '1.9rem', color: '#fff', margin: '0 0 8px', letterSpacing: '-0.02em' }}>
            Eşleştin!
          </h2>
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.9rem', marginBottom: 28, lineHeight: 1.55 }}>
            <strong style={{ color: '#e91e8c' }}>{creator.name}</strong> seni beğendi!<br />
            Şimdi mesajlaşmaya başlayabilirsiniz.
          </p>
        </motion.div>

        <motion.button
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          whileTap={{ scale: 0.95 }}
          onClick={onMessage}
          style={{
            width: '100%', background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
            border: 'none', borderRadius: 18, padding: '16px',
            color: '#fff', fontWeight: 800, fontSize: '1rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            boxShadow: '0 10px 30px rgba(233,30,140,0.55)', marginBottom: 12,
            boxSizing: 'border-box',
          }}
        >
          <MessageCircle size={18} /> Mesaj Gönder
        </motion.button>

        <motion.button
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
          onClick={onProfile}
          style={{
            width: '100%', background: 'rgba(255,255,255,0.07)',
            border: '1px solid rgba(255,255,255,0.14)', borderRadius: 18, padding: '14px',
            color: 'rgba(255,255,255,0.75)', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
            marginBottom: 10, boxSizing: 'border-box',
          }}
        >
          Profili Gör
        </motion.button>

        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', padding: '8px' }}>
          Daha Sonra
        </button>
      </motion.div>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Empty State
══════════════════════════════════════════════════════════════════════════ */
function EmptyState({ onReset, matchCount, onMessages }: { onReset: () => void; matchCount: number; onMessages: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
      style={{ textAlign: 'center', padding: '0 24px' }}
    >
      <div style={{ fontSize: '4rem', marginBottom: 16 }}>🎊</div>
      <h3 style={{ fontWeight: 900, fontSize: '1.4rem', color: '#1C1A2E', margin: '0 0 8px' }}>Herkesi Gördün!</h3>
      <p style={{ color: '#9898B0', fontSize: '0.88rem', lineHeight: 1.6, marginBottom: 28 }}>
        {matchCount > 0
          ? <>Toplam <strong style={{ color: '#E91E8C' }}>{matchCount}</strong> eşleşme yaptın. Onlarla mesajlaşmaya başla!</>
          : 'Yeniden başlayarak daha fazla yaratıcı keşfedebilirsin.'}
      </p>
      {matchCount > 0 && (
        <motion.button whileTap={{ scale: 0.95 }} onClick={onMessages} style={{
          background: 'linear-gradient(135deg,#E91E8C,#9B27AF)', border: 'none', borderRadius: 16, padding: '14px 28px',
          color: '#fff', fontWeight: 800, fontSize: '0.95rem', cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          margin: '0 auto 12px', boxShadow: '0 6px 24px rgba(233,30,140,0.35)',
          boxSizing: 'border-box',
        }}>
          <MessageCircle size={16} /> Eşleşmelerimi Gör
        </motion.button>
      )}
      <button onClick={onReset} style={{
        background: '#F5F0EC', border: '1px solid rgba(0,0,0,0.08)',
        borderRadius: 14, padding: '12px 24px',
        color: '#6B6B80', fontWeight: 700, fontSize: '0.88rem', cursor: 'pointer',
        margin: '0 auto', display: 'block',
      }}>
        Yeniden Başla
      </button>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   Helpers
══════════════════════════════════════════════════════════════════════════ */
function ActionBtn({ children, onClick, size, bg, border, shadow }: {
  children: React.ReactNode; onClick: () => void;
  size: number; bg: string; border: string; shadow: string;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.84 }}
      whileHover={{ scale: 1.06 }}
      onClick={onClick}
      style={{
        width: size, height: size, borderRadius: '50%',
        background: bg, border: `1.5px solid ${border}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', flexShrink: 0,
        boxShadow: `0 6px 24px ${shadow}`,
        backdropFilter: 'blur(8px)',
      }}
    >
      {children}
    </motion.button>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span style={{
      padding: '4px 12px', borderRadius: 50, fontSize: '0.7rem', fontWeight: 600,
      background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.15)',
      color: 'rgba(255,255,255,0.75)',
    }}>
      {children}
    </span>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <div style={{ textAlign: 'center' }}>
      <AnimatePresence mode="popLayout">
        <motion.p
          key={value}
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 12, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          style={{ fontWeight: 900, fontSize: '1.1rem', color, margin: 0 }}
        >
          {value}
        </motion.p>
      </AnimatePresence>
      <p style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.32)', margin: 0 }}>{label}</p>
    </div>
  );
}
