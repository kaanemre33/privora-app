import React, {
  useState, useRef, useEffect, useCallback, memo, useMemo,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart, Lock, Play, Pause, VolumeX, Volume2,
  MessageCircle, Share2, ChevronUp, Plus,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { spendCoins, getBalance } from '@/lib/coins';
import { buildFeed, recordLike, recordUnlike, recordView, recordUnlock } from '@/lib/algorithm';

/* ─── Props ─────────────────────────────────────────────────────────── */
interface ExplorePageProps {
  onSelectCreator?: (id: string) => void;
  isActive?: boolean;
}

/* ─── Helpers ─────────────────────────────────────────────────────────── */
function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000)     return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

function sv(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

/* ─── Price / lock tiers ─────────────────────────────────────────────── */
const LOCK_PRICES = [10, 50, 100, 500] as const;
type LockPrice = typeof LOCK_PRICES[number];

const priceColor = (p: LockPrice) =>
  p === 10 ? '#9b27af' : p === 50 ? '#e91e8c' : p === 100 ? '#f59e0b' : '#22c55e';
const priceLabel = (p: LockPrice) =>
  p === 10 ? 'Düşük' : p === 50 ? 'Orta' : p === 100 ? 'Premium' : 'VIP';

/* ─── Static data ────────────────────────────────────────────────────── */
const CREATORS = [
  { name: 'Zeynep Arslan',  handle: 'zeyneparslan',  seed: 11, city: 'İstanbul' },
  { name: 'Selin Çelik',    handle: 'selincelik',    seed: 27, city: 'Antalya'  },
  { name: 'Elif Kaya',      handle: 'elifkaya',      seed: 55, city: 'İzmir'    },
  { name: 'Ayşe Demir',     handle: 'aysedemiir',    seed: 34, city: 'Bodrum'   },
  { name: 'Ceren Yıldız',   handle: 'cerenyildiz_',  seed: 72, city: 'Çeşme'    },
  { name: 'Merve Şahin',    handle: 'mervesahin34',  seed: 18, city: 'İstanbul' },
  { name: 'Burcu Aydın',    handle: 'burcuaydin',    seed: 45, city: 'Muğla'    },
  { name: 'Tuğçe Polat',    handle: 'tugcepolat',    seed: 83, city: 'Ankara'   },
  { name: 'Naz Erdoğan',    handle: 'nazerdogan',    seed: 60, city: 'Alanya'   },
  { name: 'Lara Şen',       handle: 'larasen_',      seed: 90, city: 'İzmir'    },
  { name: 'Pınar Koç',      handle: 'pinarkocc',     seed: 38, city: 'Bodrum'   },
  { name: 'Deniz Yılmaz',   handle: 'denizyilmaz',   seed: 22, city: 'Trabzon'  },
];

const CAPTIONS = [
  'Doğanın güzelliği 🌊✨', 'Güneş ve huzur ☀️', 'Yeni içerik geldi 🎬',
  'Akşam keyfi 🌙', 'Enerji dolu gün 💦', 'Gün batımı anları 🌅',
  'Hafta sonu vibes 🔥', 'Tatil modunda 🏖️', 'Yaz başlıyor ☀️',
  'Good vibes only ✨', "Şehirden selamlar 🌆", 'Sabah rutini 💪',
  'Yeni içerik serisi 🎬', 'Premium içerik 💎', 'Hafta sonu keyfi 🎉',
  'Antalya\'dan bir gün 🌴', 'Yaşam dolu 🌿', 'Sabah yürüyüşü 🏃',
  'Gün batımı 🌇', 'Mavi gökyüzü 💙', 'Aktif yaşam 🏋️', 'Renkli anlar 🌺',
  'Yolculuk başlıyor ✈️', 'Doğa ve huzur 🌿', 'Güzel anlar 🥰',
];

// picsum seed tabanlı — loremflickr artık kullanılmıyor
const TAGS = [
  'city,travel', 'nature,outdoor', 'lifestyle,fashion',
  'portrait,photography', 'travel,adventure', 'fitness,sport',
  'food,cooking', 'art,creative', 'music,entertainment',
  'technology,modern', 'architecture,design', 'nature,landscape',
];

/* ─── Reel item type ─────────────────────────────────────────────────── */
interface Reel {
  id: string;
  creator: typeof CREATORS[number];
  imgSeed: number;
  tag: string;
  caption: string;
  likes: number;
  comments: number;
  views: number;
  dur: number;          // seconds
  locked: boolean;
  price: LockPrice | null;
}

/* ─── Portrait video pool (free CDN, no API key) ────────────────────── */
const VIDEO_POOL = [
  'https://assets.mixkit.co/videos/preview/mixkit-woman-at-the-beach-34165-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-portrait-of-a-woman-outdoors-1065-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-young-woman-having-fun-in-the-pool-1214-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-smiling-woman-looking-down-53-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-running-on-the-beach-1230-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-in-neon-sign-1232-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-young-woman-in-a-sunflower-field-1208-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-fashionable-woman-posing-in-urban-background-39581-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-posing-in-modern-city-39655-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-close-up-of-a-woman-smiling-and-looking-at-the-camera-27463-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-girl-in-neon-sign-1233-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-with-sunglasses-posing-royalty-free-stock-footage-22655-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-young-woman-looking-at-camera-in-studio-11-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-in-fashion-posing-in-black-background-41-large.mp4',
  'https://assets.mixkit.co/videos/preview/mixkit-woman-with-long-flowing-hair-in-slow-motion-1182-large.mp4',
];

/* ─── Build 120 reels (deterministic, 30% locked) ────────────────────── */
const REELS: Reel[] = (() => {
  const list: Reel[] = [];
  for (let i = 0; i < 120; i++) {
    const locked = sv(i * 7 + 3) < 0.30;
    const priceIdx = Math.floor(sv(i * 3 + 7) * 4);
    list.push({
      id: `r${i}`,
      creator: CREATORS[i % CREATORS.length],
      imgSeed: i + 1,
      tag: TAGS[i % TAGS.length],
      caption: CAPTIONS[i % CAPTIONS.length],
      likes: Math.floor(sv(i * 7 + 2) * 80_000) + 500,
      comments: Math.floor(sv(i * 5 + 3) * 3_000) + 20,
      views: Math.floor(sv(i * 11 + 4) * 500_000) + 5_000,
      dur: Math.floor(sv(i * 13 + 5) * 50) + 10,
      locked,
      price: locked ? LOCK_PRICES[priceIdx] : null,
    });
  }
  return list;
})();

/* ─── Single reel card ───────────────────────────────────────────────── */
interface CardProps {
  reel: Reel;
  index: number;
  isActive: boolean;
  isNear: boolean;
  unlocked: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onVisible: (i: number) => void;
  onUnlock: (i: number) => void;
  onLike: (reelId: string, creatorHandle: string, isLiking: boolean) => void;
}

const ReelCard = memo(function ReelCard({
  reel, index, isActive, isNear, unlocked, muted, onToggleMute, onVisible, onUnlock, onLike,
}: CardProps) {
  const cardRef      = useRef<HTMLDivElement>(null);
  const videoRef     = useRef<HTMLVideoElement>(null);
  const shouldPlayRef = useRef(false);

  const [liked,    setLiked]    = useState(false);
  const [likeAnim, setLikeAnim] = useState(false);
  const [playing,  setPlaying]  = useState(false);
  const [progress, setProgress] = useState(0);
  const [videoErr, setVideoErr] = useState(false);

  /* Pick a video URL deterministically from the pool */
  const videoUrl  = VIDEO_POOL[reel.imgSeed % VIDEO_POOL.length];
  const posterUrl = `https://picsum.photos/seed/reel${reel.imgSeed}/720/1280`;
  const avatarUrl = `https://randomuser.me/api/portraits/women/${(reel.creator.seed % 99) + 1}.jpg`;

  /* ── IntersectionObserver → notify parent of active card ── */
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) onVisible(index); },
      { threshold: 0.6 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [index, onVisible]);

  /* ── Load / unload video src based on proximity ── */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isNear && !videoErr) {
      if (v.getAttribute('src') !== videoUrl) {
        v.setAttribute('src', videoUrl);
        v.load(); /* start buffering; canplay fires when ready → play() called there */
      }
    } else {
      v.pause();
      v.removeAttribute('src');
      v.load(); /* release network resources */
      setProgress(0);
    }
  }, [isNear, videoUrl, videoErr]);

  /* ── shouldPlayRef keeps track of intent so canplay handler can trigger ── */
  useEffect(() => {
    shouldPlayRef.current = isActive && unlocked && !videoErr;
  }, [isActive, unlocked, videoErr]);

  /* ── Play / pause based on active + unlocked ── */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive && unlocked && !videoErr) {
      /* Only call play if the video has a src and readyState > 0 */
      if (v.readyState >= 2) {
        v.play().catch(() => {});
      }
      /* Otherwise onCanPlay will fire and trigger play() */
    } else {
      v.pause();
      if (!isActive) setProgress(0);
    }
  }, [isActive, unlocked, videoErr]);

  /* ── Sync muted ── */
  useEffect(() => {
    const v = videoRef.current;
    if (v) v.muted = muted;
  }, [muted]);

  /* ── canplay → play if this card is active ── */
  const handleCanPlay = useCallback(() => {
    if (shouldPlayRef.current) {
      videoRef.current?.play().catch(() => {});
    }
  }, []);

  /* ── timeupdate → real progress bar ── */
  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  }, []);

  const handleVideoPlay  = () => setPlaying(true);
  const handleVideoPause = () => setPlaying(false);
  const handleVideoEnded = () => { setProgress(0); };

  /* ── Tap → play / pause ── */
  const handleTap = useCallback(() => {
    if (!unlocked) return;
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [unlocked]);

  /* ── Double-tap → like ── */
  const handleDblTap = useCallback(() => {
    if (!unlocked) return;
    if (!liked) { setLiked(true); onLike(reel.id, reel.creator.handle, true); }
    setLikeAnim(true);
    setTimeout(() => setLikeAnim(false), 900);
  }, [unlocked, liked, onLike, reel.id, reel.creator.handle]);

  return (
    <div
      ref={cardRef}
      style={{
        width: '100%',
        height: 'calc(100svh - 58px)',
        scrollSnapAlign: 'start',
        scrollSnapStop: 'always',
        position: 'relative',
        background: '#000',
        overflow: 'hidden',
        flexShrink: 0,
        userSelect: 'none',
      }}
      onClick={handleTap}
      onDoubleClick={handleDblTap}
    >
      {/* ── Poster image (shown while video loads or on error) ── */}
      {isNear && (
        <img
          src={posterUrl}
          alt=""
          draggable={false}
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            filter: !unlocked ? 'blur(30px) brightness(0.35) saturate(0.5)' : 'none',
            transform: !unlocked ? 'scale(1.12)' : 'none',
            transition: 'filter 0.6s, transform 0.6s',
          }}
        />
      )}

      {/* ── Real video element ── */}
      <video
        ref={videoRef}
        muted={muted}
        playsInline
        loop
        preload="auto"
        poster={posterUrl}
        onCanPlay={handleCanPlay}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handleVideoPlay}
        onPause={handleVideoPause}
        onEnded={handleVideoEnded}
        onError={() => setVideoErr(true)}
        style={{
          position: 'absolute', inset: 0,
          width: '100%', height: '100%',
          objectFit: 'cover',
          display: isNear && !videoErr ? 'block' : 'none',
          filter: !unlocked ? 'blur(30px) brightness(0.35) saturate(0.5)' : 'none',
          transform: !unlocked ? 'scale(1.12)' : 'none',
          transition: 'filter 0.6s, transform 0.6s',
        }}
      />

      {/* ── Gradient overlay (unlocked only) ── */}
      {unlocked && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.18) 100%)',
        }} />
      )}

      {/* ── Progress bar (real, from video timeupdate) ── */}
      {unlocked && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: 3, background: 'rgba(255,255,255,0.15)', zIndex: 30,
        }}>
          <div style={{
            height: '100%',
            width: `${progress}%`,
            background: 'linear-gradient(90deg,#e91e8c,#9b27af)',
            transition: 'width 0.1s linear',
            borderRadius: '0 3px 3px 0',
          }} />
        </div>
      )}

      {/* ── LOCKED OVERLAY ── */}
      {!unlocked && reel.locked && reel.price && (
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 16, zIndex: 20, padding: '0 32px',
        }}>
          {/* Lock icon ring */}
          <div style={{
            width: 72, height: 72, borderRadius: '50%',
            background: `linear-gradient(135deg,${priceColor(reel.price)},#7c3aed)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 0 48px ${priceColor(reel.price)}66`,
          }}>
            <Lock size={30} color="#fff" />
          </div>

          {/* Creator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              width: 36, height: 36, borderRadius: '50%', overflow: 'hidden',
              border: '2px solid rgba(255,255,255,0.5)',
            }}>
              <img src={avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: '0.9rem' }}>
                @{reel.creator.handle}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.7rem' }}>
                📍 {reel.creator.city}
              </div>
            </div>
          </div>

          {/* Caption blurred */}
          <p style={{
            color: 'rgba(255,255,255,0.5)', fontSize: '0.82rem', textAlign: 'center',
            filter: 'blur(4px)', userSelect: 'none', lineHeight: 1.4,
          }}>
            {reel.caption}
          </p>

          {/* Price label */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            background: 'rgba(255,255,255,0.08)', borderRadius: 20,
            padding: '6px 16px', border: `1px solid ${priceColor(reel.price)}44`,
          }}>
            <span style={{ color: priceColor(reel.price), fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase' }}>
              {priceLabel(reel.price)}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.7rem' }}>·</span>
            <span style={{ color: '#fff', fontSize: '0.72rem', fontWeight: 700 }}>
              {reel.dur}s video
            </span>
          </div>

          {/* Unlock button */}
          <motion.button
            whileTap={{ scale: 0.93 }}
            onClick={e => { e.stopPropagation(); onUnlock(index); }}
            style={{
              background: `linear-gradient(135deg,${priceColor(reel.price)},#e91e8c)`,
              border: 'none', borderRadius: 16, padding: '14px 40px',
              color: '#fff', fontWeight: 900, fontSize: '1rem',
              cursor: 'pointer', letterSpacing: '0.02em',
              boxShadow: `0 10px 40px ${priceColor(reel.price)}55`,
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <span style={{ fontSize: '1rem' }}>🪙</span>
            {reel.price} Jeton ile İzle
          </motion.button>
        </div>
      )}

      {/* ── Play / Pause indicator ── */}
      <AnimatePresence>
        {unlocked && !playing && (
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.4 }}
            transition={{ duration: 0.25 }}
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none', zIndex: 15,
            }}
          >
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Play size={28} color="#fff" fill="#fff" style={{ marginLeft: 3 }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Double-tap heart ── */}
      <AnimatePresence>
        {likeAnim && (
          <motion.div
            initial={{ opacity: 1, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1.4 }}
            exit={{ opacity: 0, scale: 2 }}
            transition={{ duration: 0.55 }}
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none', zIndex: 25,
            }}
          >
            <Heart size={84} fill="#e91e8c" color="#e91e8c"
              style={{ filter: 'drop-shadow(0 0 30px rgba(233,30,140,0.95))' }} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── RIGHT ACTION BAR ── */}
      {(unlocked || true) && (
        <div style={{
          position: 'absolute', right: 12, bottom: 100, zIndex: 30,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 22,
        }}>
          {/* Avatar + follow */}
          <div style={{ position: 'relative', marginBottom: 4 }}>
            <div style={{
              width: 46, height: 46, borderRadius: '50%', overflow: 'hidden',
              border: '2.5px solid #fff', boxShadow: '0 2px 14px rgba(0,0,0,0.7)',
            }}>
              <img src={avatarUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div style={{
              position: 'absolute', bottom: -9, left: '50%', transform: 'translateX(-50%)',
              width: 20, height: 20, borderRadius: '50%',
              background: 'linear-gradient(135deg,#e91e8c,#7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: '2.5px solid #000', cursor: 'pointer',
            }}>
              <Plus size={11} color="#fff" />
            </div>
          </div>

          {/* Like */}
          <ActionBtn
            icon={<Heart size={30} fill={liked ? '#e91e8c' : 'none'} color={liked ? '#e91e8c' : '#fff'} />}
            label={fmtNum(reel.likes + (liked ? 1 : 0))}
            onClick={e => {
              e.stopPropagation();
              if (!unlocked) { onUnlock(index); return; }
              const next = !liked;
              setLiked(next);
              onLike(reel.id, reel.creator.handle, next);
            }}
          />

          {/* Comments */}
          <ActionBtn
            icon={<MessageCircle size={29} color="#fff" />}
            label={fmtNum(reel.comments)}
            onClick={e => e.stopPropagation()}
          />

          {/* Lock / Share */}
          {!unlocked && reel.price ? (
            <ActionBtn
              icon={
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: `linear-gradient(135deg,${priceColor(reel.price)},#7c3aed)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Lock size={15} color="#fff" />
                </div>
              }
              label={`${reel.price}🪙`}
              onClick={e => { e.stopPropagation(); onUnlock(index); }}
            />
          ) : (
            <ActionBtn
              icon={<Share2 size={27} color="#fff" />}
              label="Paylaş"
              onClick={e => e.stopPropagation()}
            />
          )}

          {/* Mute */}
          <button
            onClick={e => { e.stopPropagation(); onToggleMute(); }}
            style={{
              width: 38, height: 38, borderRadius: '50%',
              background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(6px)',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            {muted
              ? <VolumeX size={18} color="#fff" />
              : <Volume2 size={18} color="#fff" />
            }
          </button>
        </div>
      )}

      {/* ── BOTTOM INFO (username + caption) ── */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 72,
        padding: '16px 16px 24px', zIndex: 30,
        pointerEvents: 'none',
      }}>
        {/* Username row */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6,
        }}>
          <span style={{
            color: '#fff', fontWeight: 900, fontSize: '0.92rem',
            textShadow: '0 1px 8px rgba(0,0,0,0.95)',
          }}>
            @{reel.creator.handle}
          </span>
          <span style={{
            width: 16, height: 16, borderRadius: '50%',
            background: 'linear-gradient(135deg,#e91e8c,#7c3aed)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '0.55rem', color: '#fff', fontWeight: 900, flexShrink: 0,
          }}>✓</span>
          <span style={{
            fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)',
            textShadow: '0 1px 4px rgba(0,0,0,0.8)',
          }}>
            · {reel.creator.city}
          </span>
        </div>

        {/* Caption */}
        <p style={{
          color: unlocked ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.35)',
          fontSize: '0.83rem', margin: 0, lineHeight: 1.45,
          textShadow: '0 1px 8px rgba(0,0,0,0.95)',
          filter: unlocked ? 'none' : 'blur(3px)',
        }}>
          {reel.caption}
        </p>

        {/* Stats row (unlocked) */}
        {unlocked && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
            <span style={{ color: 'rgba(255,255,255,0.45)', fontSize: '0.68rem', textShadow: '0 1px 4px rgba(0,0,0,0.8)' }}>
              👁 {fmtNum(reel.views)}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.63rem' }}>·</span>
            <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.68rem' }}>
              ⏱ {reel.dur}s
            </span>
          </div>
        )}
      </div>
    </div>
  );
});

/* ─── Small helper: action button ───────────────────────────────────── */
function ActionBtn({
  icon, label, onClick,
}: { icon: React.ReactNode; label: string; onClick: React.MouseEventHandler }) {
  return (
    <motion.button
      whileTap={{ scale: 0.68 }}
      onClick={onClick}
      style={{
        background: 'none', border: 'none', cursor: 'pointer', padding: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
      }}
    >
      {icon}
      <span style={{
        color: '#fff', fontSize: '0.68rem', fontWeight: 700,
        textShadow: '0 1px 6px rgba(0,0,0,0.9)',
      }}>{label}</span>
    </motion.button>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────── */
export function ExplorePage({ isActive = true }: ExplorePageProps) {
  const { currentUser } = useAuth();
  const username = currentUser?.username ?? '';

  /* Session salt — unique per page-open, drives exploration randomness */
  const sessionSalt = useRef(Math.floor(Math.random() * 999999)).current;

  /* Algorithm-sorted feed — rebuilt occasionally as user signals accumulate */
  const [sortedReels, setSortedReels] = useState(() => buildFeed(REELS, username, sessionSalt));
  const viewCountRef = useRef(0);

  const [activeIdx, setActiveIdx]   = useState(0);
  const [balance, setBalance]       = useState(() => getBalance(username));
  const [muted, setMuted]           = useState(true);
  const [errorMsg, setErrorMsg]     = useState<string | null>(null);
  const [unlockedSet, setUnlockedSet] = useState<Set<number>>(
    () => new Set(sortedReels.map((r, i) => (r.locked ? -1 : i)).filter(i => i >= 0)),
  );

  /* Record a view signal and rebuild feed every 5 views */
  const handleVisible = useCallback((i: number) => {
    setActiveIdx(i);
    const reel = sortedReels[i];
    if (!reel) return;
    recordView(username, reel.id, reel.creator.handle);
    viewCountRef.current += 1;
    if (viewCountRef.current % 5 === 0) {
      setSortedReels(buildFeed(REELS, username, sessionSalt));
    }
  }, [username, sortedReels, sessionSalt]);

  /* Unlock: spend jetons + record price-tier signal */
  const handleUnlock = useCallback((i: number) => {
    const reel = sortedReels[i];
    if (!reel.price) return;
    const ok = spendCoins(username, reel.price, `Reels kilit: @${reel.creator.handle}`);
    if (!ok) {
      setErrorMsg('Yetersiz jeton! Profil sayfasından jeton satın al.');
      setTimeout(() => setErrorMsg(null), 3000);
      return;
    }
    recordUnlock(username, reel.price);
    setBalance(getBalance(username));
    setUnlockedSet(prev => new Set([...prev, i]));
  }, [username, sortedReels]);

  /* Like signal handler */
  const handleLike = useCallback((reelId: string, creatorHandle: string, isLiking: boolean) => {
    if (isLiking) recordLike(username, reelId, creatorHandle);
    else recordUnlike(username, creatorHandle);
  }, [username]);

  /* Render window: only ±2 cards from active to keep DOM lean */
  const visibleRange = useMemo(
    () => ({ start: Math.max(0, activeIdx - 2), end: Math.min(sortedReels.length - 1, activeIdx + 2) }),
    [activeIdx, sortedReels.length],
  );

  return (
    <div style={{
      height: 'calc(100svh - 58px)',
      background: '#000',
      position: 'relative',
      overflow: 'hidden',
    }}>

      {/* ── Error toast ── */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            style={{
              position: 'absolute', top: 14, left: 12, right: 12, zIndex: 100,
              background: 'rgba(239,68,68,0.95)', borderRadius: 12,
              padding: '11px 16px', color: '#fff', fontSize: '0.84rem',
              fontWeight: 700, textAlign: 'center', backdropFilter: 'blur(10px)',
            }}
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Top HUD ── */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 14px 0', pointerEvents: 'none',
      }}>
        {/* Jeton badge */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 5,
          background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)',
          borderRadius: 20, padding: '5px 12px',
          border: '1px solid rgba(233,30,140,0.3)',
          pointerEvents: 'auto',
        }}>
          <span style={{ fontSize: '0.78rem' }}>🪙</span>
          <span style={{ color: '#e91e8c', fontWeight: 900, fontSize: '0.82rem' }}>{balance}</span>
        </div>

        {/* Title */}
        <div style={{
          color: '#fff', fontWeight: 900, fontSize: '0.9rem',
          letterSpacing: '0.08em', textShadow: '0 1px 8px rgba(0,0,0,0.9)',
        }}>
          🎬 Reels
        </div>

        {/* Counter */}
        <div style={{
          background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(6px)',
          borderRadius: 16, padding: '4px 10px',
          color: 'rgba(255,255,255,0.6)', fontSize: '0.68rem', fontWeight: 700,
        }}>
          {activeIdx + 1}/{sortedReels.length}
        </div>
      </div>

      {/* ── Scroll container ── */}
      <div
        style={{
          height: '100%',
          overflowY: 'scroll',
          scrollSnapType: 'y mandatory',
          scrollBehavior: 'auto',
          WebkitOverflowScrolling: 'touch',
          overscrollBehavior: 'contain',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
        } as React.CSSProperties}
      >
        {sortedReels.map((reel, i) => (
          <ReelCard
            key={reel.id}
            reel={reel}
            index={i}
            isActive={i === activeIdx}
            isNear={i >= visibleRange.start && i <= visibleRange.end}
            unlocked={unlockedSet.has(i)}
            muted={muted}
            onToggleMute={() => setMuted(v => !v)}
            onVisible={handleVisible}
            onUnlock={handleUnlock}
            onLike={handleLike}
          />
        ))}
      </div>

      {/* ── First-visit swipe hint ── */}
      {activeIdx === 0 && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ delay: 2, duration: 1.2 }}
          style={{
            position: 'absolute', bottom: 76, left: '50%', transform: 'translateX(-50%)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3,
            pointerEvents: 'none', zIndex: 40,
          }}
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
          >
            <ChevronUp size={24} color="rgba(255,255,255,0.55)" />
          </motion.div>
          <span style={{
            color: 'rgba(255,255,255,0.4)', fontSize: '0.7rem', fontWeight: 600,
            textShadow: '0 1px 4px rgba(0,0,0,0.8)',
          }}>
            Kaydır
          </span>
        </motion.div>
      )}
    </div>
  );
}
