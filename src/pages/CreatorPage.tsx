import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MessageCircle, MapPin } from 'lucide-react';
import { Creator } from '@/data/creators';
import { getMatchGallery } from '@/data/creatorImages';

function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace('.0', '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace('.0', '') + 'K';
  return String(n);
}

interface CreatorPageProps {
  creator: Creator;
  onBack: () => void;
  onMessage?: () => void;
}

export function CreatorPage({ creator, onBack, onMessage }: CreatorPageProps) {
  const creatorIdx = parseInt(creator.id.replace('creator_', ''), 10) || 1;
  const photos = getMatchGallery(creator.username, creatorIdx, creator.gender);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [imgErr, setImgErr] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const goNext = () => setPhotoIdx(i => Math.min(i + 1, photos.length - 1));
  const goPrev = () => setPhotoIdx(i => Math.max(i - 1, 0));

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) { if (diff > 0) goNext(); else goPrev(); }
    touchStartX.current = null;
  };

  const currentSrc = imgErr
    ? creator.avatar
    : (photos[photoIdx] || creator.avatar);

  return (
    <div style={{ minHeight: '100vh', background: '#F5EFE8', paddingBottom: 100 }}>

      {/* Photo gallery */}
      <div
        style={{
          position: 'relative', width: '100%',
          aspectRatio: '3/4', maxHeight: '72vh',
          overflow: 'hidden', background: '#E8E0D5',
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={photoIdx}
            src={currentSrc}
            alt={creator.name}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{
              position: 'absolute', inset: 0,
              width: '100%', height: '100%', objectFit: 'cover',
              display: 'block',
            }}
            onError={() => setImgErr(true)}
            draggable={false}
          />
        </AnimatePresence>

        {/* Progress bars */}
        {photos.length > 1 && (
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            display: 'flex', gap: 4, padding: '52px 16px 8px', zIndex: 10,
          }}>
            {photos.map((_, i) => (
              <div
                key={i}
                onClick={() => setPhotoIdx(i)}
                style={{
                  flex: 1, height: 3, borderRadius: 2, cursor: 'pointer',
                  background: i === photoIdx ? '#fff' : 'rgba(255,255,255,0.4)',
                  boxShadow: i === photoIdx ? '0 0 4px rgba(255,255,255,0.6)' : 'none',
                  transition: 'background 0.2s',
                }}
              />
            ))}
          </div>
        )}

        {/* Bottom gradient */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: '55%',
          background: 'linear-gradient(transparent, rgba(0,0,0,0.78))',
          pointerEvents: 'none',
        }} />

        {/* Back button */}
        <button
          onClick={onBack}
          style={{
            position: 'absolute', top: 52, left: 16, zIndex: 20,
            width: 38, height: 38, borderRadius: '50%',
            background: 'rgba(255,255,255,0.88)',
            border: 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 12px rgba(0,0,0,0.18)',
          }}
        >
          <ArrowLeft size={18} color="#1C1A2E" />
        </button>

        {/* Tap zones for navigation */}
        {photos.length > 1 && (
          <>
            <div
              onClick={goPrev}
              style={{
                position: 'absolute', left: 0, top: 0, bottom: 0, width: '35%',
                zIndex: 5, cursor: 'pointer',
              }}
            />
            <div
              onClick={goNext}
              style={{
                position: 'absolute', right: 0, top: 0, bottom: 0, width: '35%',
                zIndex: 5, cursor: 'pointer',
              }}
            />
          </>
        )}

        {/* Creator info overlay */}
        <div style={{
          position: 'absolute', bottom: 18, left: 18, right: 18, zIndex: 10,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <h1 style={{ fontWeight: 900, fontSize: '1.6rem', color: '#fff', margin: 0, letterSpacing: '-0.02em' }}>
              {creator.name}
            </h1>
            <span style={{ fontWeight: 700, fontSize: '1.3rem', color: 'rgba(255,255,255,0.75)' }}>
              {creator.age}
            </span>
            {creator.isVerified && (
              <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#1d9bf0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5l2.2 2.2 3.8-3.8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
          <p style={{
            color: 'rgba(255,255,255,0.72)', fontSize: '0.82rem',
            display: 'flex', alignItems: 'center', gap: 4, margin: 0,
          }}>
            <MapPin size={12} /> {creator.city}
            <span style={{ marginLeft: 8, color: '#4ade80', fontWeight: 700, fontSize: '0.72rem' }}>● Çevrimiçi</span>
          </p>
        </div>
      </div>

      {/* Info + Message section */}
      <div style={{ padding: '20px 20px 0' }}>

        {creator.bio && (
          <p style={{
            fontSize: '0.9rem', color: '#555577', lineHeight: 1.65,
            margin: '0 0 20px', fontWeight: 400,
          }}>
            {creator.bio}
          </p>
        )}

        {/* Tags */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
          {creator.gender === 'female' && (
            <span style={tagStyle('#E91E8C', 'rgba(233,30,140,0.1)')}>♀ Kadın</span>
          )}
          {creator.gender === 'male' && (
            <span style={tagStyle('#6495ed', 'rgba(100,149,237,0.1)')}>♂ Erkek</span>
          )}
          <span style={tagStyle('#9B27AF', 'rgba(155,39,175,0.1)')}>💋 Premium</span>
          <span style={tagStyle('#f59e0b', 'rgba(245,158,11,0.1)')}>📍 {creator.city}</span>
        </div>

        {/* Message button */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onMessage}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg,#E91E8C,#9B27AF)',
            border: 'none', borderRadius: 18, padding: '17px',
            color: '#fff', fontWeight: 800, fontSize: '1rem', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
            boxShadow: '0 8px 32px rgba(233,30,140,0.38)',
            boxSizing: 'border-box',
          }}
        >
          <MessageCircle size={20} /> Mesaj Gönder
        </motion.button>

        {/* Photo counter hint */}
        {photos.length > 1 && (
          <p style={{
            textAlign: 'center', fontSize: '0.72rem', color: '#AAAAAA',
            margin: '12px 0 0',
          }}>
            {photoIdx + 1} / {photos.length} fotoğraf • kaydırarak geçin
          </p>
        )}

      </div>
    </div>
  );
}

function tagStyle(color: string, bg: string): React.CSSProperties {
  return {
    background: bg,
    border: `1px solid ${color}33`,
    borderRadius: 20, padding: '4px 12px',
    fontSize: '0.74rem', fontWeight: 700, color,
  };
}
