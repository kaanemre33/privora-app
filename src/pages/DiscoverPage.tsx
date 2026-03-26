import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, Bell } from 'lucide-react';
import { CREATORS, Creator } from '@/data/creators';
import { getOnlineCreatorIds } from '@/lib/engagement';
import { AppNotification, NOTIF_EVENT } from '@/lib/engagement';

interface DiscoverPageProps {
  onSelectCreator: (creator: Creator) => void;
}

export function DiscoverPage({ onSelectCreator }: DiscoverPageProps) {
  const [query, setQuery] = useState('');
  const [onlineIds, setOnlineIds] = useState<Set<string>>(() => getOnlineCreatorIds());
  const [unreadNotifs, setUnreadNotifs] = useState(0);

  // Refresh online status every 3 minutes
  useEffect(() => {
    const id = setInterval(() => setOnlineIds(getOnlineCreatorIds()), 3 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // Track unread notification count
  useEffect(() => {
    const handler = () => setUnreadNotifs(n => n + 1);
    window.addEventListener(NOTIF_EVENT, handler);
    return () => window.removeEventListener(NOTIF_EVENT, handler);
  }, []);

  const onlineCount = onlineIds.size;

  const filtered = useMemo(() => {
    if (!query.trim()) return CREATORS;
    const q = query.toLowerCase();
    return CREATORS.filter(c =>
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.username.toLowerCase().includes(q)
    );
  }, [query]);

  // Prioritize online creators in the list
  const sorted = useMemo(() => {
    if (query.trim()) return filtered;
    return [...filtered].sort((a, b) => {
      const aOn = onlineIds.has(a.id) ? 0 : 1;
      const bOn = onlineIds.has(b.id) ? 0 : 1;
      return aOn - bOn;
    });
  }, [filtered, onlineIds, query]);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', paddingBottom: 90 }}>

      {/* Sticky Header */}
      <div style={{
        position: 'sticky', top: 0, zIndex: 20,
        background: 'rgba(10,10,10,0.96)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        padding: '14px 16px 12px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span style={{ fontSize: '1.35rem' }}>🔥</span>
            <span style={{ fontWeight: 900, fontSize: '1.25rem', color: '#fff', letterSpacing: '-0.4px' }}>Privora</span>
          </div>

          <span style={{
            background: 'linear-gradient(135deg,#e91e8c,#9b27af)',
            borderRadius: 20, padding: '3px 12px',
            fontSize: '0.68rem', fontWeight: 700, color: '#fff',
          }}>
            {filtered.length} Yaratıcı
          </span>
        </div>

        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.3)', pointerEvents: 'none' }} />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="İsim veya şehir ara..."
            style={{
              width: '100%', boxSizing: 'border-box',
              background: 'rgba(255,255,255,0.07)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: 12, padding: '10px 14px 10px 35px',
              color: '#fff', fontSize: '0.875rem', outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Profile list — 2 columns */}
      {sorted.length === 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 20px', gap: 10 }}>
          <Search size={40} color="rgba(255,255,255,0.15)" />
          <p style={{ color: 'rgba(255,255,255,0.35)', margin: 0, fontSize: '0.9rem' }}>Sonuç bulunamadı</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 0,
          padding: '16px 0',
        }}>
          {sorted.map((creator, i) => (
            <ProfileCard
              key={creator.id}
              creator={creator}
              index={i}
              isOnline={onlineIds.has(creator.id)}
              onSelect={onSelectCreator}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileCard({
  creator, index, isOnline, onSelect,
}: {
  creator: Creator; index: number; isOnline: boolean; onSelect: (c: Creator) => void;
}) {
  const [err, setErr] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: Math.min(index * 0.018, 0.55), duration: 0.3, ease: 'easeOut' }}
      onClick={() => onSelect(creator)}
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '18px 10px',
        cursor: 'pointer',
        gap: 10,
        borderBottom: '1px solid rgba(255,255,255,0.04)',
        borderRight: index % 2 === 0 ? '1px solid rgba(255,255,255,0.04)' : 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      {/* Glowing ring + avatar */}
      <div style={{ position: 'relative' }}>
        {/* Gradient ring — brighter when online */}
        <div style={{
          width: 104, height: 104, borderRadius: '50%',
          background: isOnline
            ? 'linear-gradient(135deg, #22c55e, #e91e8c, #9b27af)'
            : 'linear-gradient(135deg, #e91e8c, #9b27af, #e91e8c)',
          padding: 3,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: isOnline
            ? '0 0 20px rgba(34,197,94,0.35), 0 0 30px rgba(233,30,140,0.2)'
            : '0 0 18px rgba(233,30,140,0.25)',
          transition: 'box-shadow 0.4s ease',
        }}>
          <div style={{
            width: '100%', height: '100%', borderRadius: '50%',
            border: '3px solid #0a0a0a',
            overflow: 'hidden', background: '#1a1a2e',
          }}>
            <img
              src={err ? `https://picsum.photos/seed/${creator.username}/200/200` : creator.avatar}
              alt={creator.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              onError={() => setErr(true)}
            />
          </div>
        </div>

        {/* Verified badge */}
        {creator.isVerified && (
          <div style={{
            position: 'absolute', bottom: 4, right: 4,
            background: '#1d9bf0', borderRadius: '50%',
            width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '2px solid #0a0a0a',
          }}>
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 5l2 2 4-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        )}

        {/* Online/offline dot */}
        {isOnline ? (
          <motion.div
            animate={{ scale: [1, 1.25, 1], opacity: [1, 0.7, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            style={{
              position: 'absolute', top: 5, left: 5,
              width: 14, height: 14, borderRadius: '50%',
              background: '#22c55e',
              border: '2.5px solid #0a0a0a',
              boxShadow: '0 0 8px rgba(34,197,94,0.9)',
            }}
          />
        ) : (
          <div style={{
            position: 'absolute', top: 5, left: 5,
            width: 14, height: 14, borderRadius: '50%',
            background: '#4b5563',
            border: '2.5px solid #0a0a0a',
          }} />
        )}
      </div>

      {/* Name + status */}
      <div style={{ textAlign: 'center' }}>
        <p style={{
          margin: 0, fontWeight: 700, fontSize: '0.875rem', color: '#fff',
          lineHeight: 1.3, letterSpacing: '-0.2px',
        }}>
          {creator.name}
        </p>
        {isOnline ? (
          <p style={{ margin: '2px 0 0', fontSize: '0.68rem', fontWeight: 700, color: '#22c55e' }}>
            ● Şu an aktif
          </p>
        ) : (
          <p style={{ margin: '2px 0 0', fontSize: '0.68rem', color: 'rgba(255,255,255,0.3)' }}>
            @{creator.username}
          </p>
        )}
      </div>

      {/* Price chip */}
      <div style={{
        background: 'rgba(233,30,140,0.12)',
        border: '1px solid rgba(233,30,140,0.25)',
        borderRadius: 20, padding: '3px 10px',
        fontSize: '0.65rem', fontWeight: 700,
        color: '#e91e8c',
      }}>
        🪙 {creator.monthlyPrice} jeton
      </div>
    </motion.div>
  );
}
