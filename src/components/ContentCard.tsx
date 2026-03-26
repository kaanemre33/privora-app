import React from 'react';
import { Heart, MessageCircle, Lock, DollarSign, Share2 } from 'lucide-react';
import { ContentItem } from '@/hooks/use-content';

const BASE = import.meta.env.BASE_URL;

function formatCount(n: number): string {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}

interface ContentCardProps {
  item: ContentItem;
  isUnlocked: boolean;
  onUnlockClick: (item: ContentItem) => void;
}

export function ContentCard({ item, isUnlocked, onUnlockClick }: ContentCardProps) {
  return (
    <div style={{
      background: 'hsl(240 10% 8%)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 16,
      overflow: 'hidden',
      marginBottom: 2,
    }}>
      {/* Post Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px' }}>
        <div style={{
          width: 38, height: 38, borderRadius: '50%',
          overflow: 'hidden', border: '2px solid #e91e8c', flexShrink: 0,
        }}>
          <img src={`${BASE}images/avatar.png`} alt="Luna" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#fff' }}>Luna ✨</span>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="7" cy="7" r="7" fill="#1d9bf0" />
              <path d="M4 7l2 2 4-4" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)' }}>{item.timeAgo}</span>
        </div>
        {!item.isFree && !isUnlocked && (
          <div style={{
            background: 'linear-gradient(135deg, #e91e8c, #9b27af)',
            borderRadius: 20, padding: '4px 10px',
            fontSize: '0.72rem', fontWeight: 700, color: '#fff',
          }}>
            🪙 {item.price}
          </div>
        )}
      </div>

      {/* Post text */}
      {item.text && (
        <p style={{ padding: '0 14px 10px', fontSize: '0.9rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.55 }}>
          {isUnlocked || item.isFree ? item.text : (
            <span style={{ filter: 'blur(5px)', userSelect: 'none', color: 'rgba(255,255,255,0.5)' }}>
              {item.text}
            </span>
          )}
        </p>
      )}

      {/* Photo/Media */}
      {item.url && (
        <div style={{ position: 'relative', width: '100%', aspectRatio: '4/3', background: '#111' }}>
          <img
            src={item.url}
            alt={item.title}
            style={{
              width: '100%', height: '100%', objectFit: 'cover',
              filter: isUnlocked || item.isFree ? 'none' : 'blur(18px)',
              transform: isUnlocked || item.isFree ? 'none' : 'scale(1.08)',
              transition: 'filter 0.4s ease',
            }}
          />
          {/* Locked overlay */}
          {!isUnlocked && !item.isFree && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.7) 100%)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12,
            }}>
              <div style={{
                width: 52, height: 52, borderRadius: '50%',
                background: 'rgba(255,255,255,0.12)', backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Lock size={22} color="#fff" />
              </div>
              <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', textAlign: 'center', padding: '0 20px' }}>
                Bu içeriği görmek için kilidi aç
              </p>
              <button
                onClick={() => onUnlockClick(item)}
                style={{
                  background: 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
                  border: 'none', borderRadius: 30, padding: '10px 28px',
                  color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
                  boxShadow: '0 6px 20px rgba(233,30,140,0.4)',
                }}
              >
                🪙 {item.price} Jeton ile Aç
              </button>
            </div>
          )}
        </div>
      )}

      {/* Locked text content CTA */}
      {!item.url && !isUnlocked && !item.isFree && (
        <div style={{ padding: '4px 14px 12px' }}>
          <button
            onClick={() => onUnlockClick(item)}
            style={{
              width: '100%', background: 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
              border: 'none', borderRadius: 12, padding: '12px',
              color: '#fff', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer',
              boxShadow: '0 6px 20px rgba(233,30,140,0.35)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            <Lock size={16} />
            🪙 {item.price} Jeton ile Aç
          </button>
        </div>
      )}

      {/* Engagement row */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 20,
        padding: '10px 14px 12px', borderTop: '1px solid rgba(255,255,255,0.05)',
      }}>
        <button style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)' }}>
          <Heart size={18} />
          <span style={{ fontSize: '0.8rem' }}>{formatCount(item.likes)}</span>
        </button>
        <button style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)' }}>
          <MessageCircle size={18} />
          <span style={{ fontSize: '0.8rem' }}>{formatCount(item.comments)}</span>
        </button>
        <button style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.5)' }}>
          <DollarSign size={16} />
          <span style={{ fontSize: '0.8rem' }}>Bahşiş</span>
        </button>
        <button style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)' }}>
          <Share2 size={16} />
        </button>
      </div>
    </div>
  );
}
