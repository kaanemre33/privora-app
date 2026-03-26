import React from 'react';
import { Heart, MessageCircle, User } from 'lucide-react';

interface BottomNavProps {
  activeTab: string;
  onChange: (tab: string) => void;
  unreadCount?: number;
  userAvatar?: string;
}

export function BottomNav({ activeTab, onChange, unreadCount = 0, userAvatar }: BottomNavProps) {
  const tabs = [
    { id: 'discover', label: 'Eşleş' },
    { id: 'messages', label: 'Mesajlar', badge: unreadCount },
    { id: 'profile', label: 'Profil' },
  ];

  return (
    <div style={{
      position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: 480,
      background: '#FFFFFF',
      borderTop: '1px solid rgba(0,0,0,0.06)',
      boxShadow: '0 -4px 28px rgba(0,0,0,0.07)',
      zIndex: 30,
      paddingBottom: 'env(safe-area-inset-bottom)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', height: 62 }}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const isProfile = tab.id === 'profile';
          const isDiscover = tab.id === 'discover';
          const isMessages = tab.id === 'messages';

          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              style={{
                position: 'relative', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center',
                flex: 1, height: '100%', gap: 4,
                background: 'none', border: 'none', cursor: 'pointer',
                padding: 0,
              }}
            >
              {/* Active indicator top */}
              {isActive && (
                <div style={{
                  position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
                  width: 28, height: 3, borderRadius: '0 0 6px 6px',
                  background: 'linear-gradient(90deg,#E91E8C,#9B27AF)',
                }} />
              )}

              {/* Icon */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                {isDiscover ? (
                  <div style={{
                    width: 40, height: 40, borderRadius: 14,
                    background: isActive
                      ? 'linear-gradient(135deg,#E91E8C,#9B27AF)'
                      : 'rgba(233,30,140,0.07)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: isActive ? '0 4px 18px rgba(233,30,140,0.38)' : 'none',
                    transition: 'all 0.25s ease',
                    border: isActive ? 'none' : '1.5px solid rgba(233,30,140,0.15)',
                  }}>
                    <Heart
                      size={19}
                      color={isActive ? '#fff' : '#E91E8C'}
                      fill={isActive ? '#fff' : 'rgba(233,30,140,0.25)'}
                    />
                  </div>
                ) : isProfile && userAvatar ? (
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%',
                    overflow: 'hidden',
                    border: isActive ? '2.5px solid #E91E8C' : '2.5px solid rgba(0,0,0,0.1)',
                    boxShadow: isActive ? '0 0 12px rgba(233,30,140,0.35)' : 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}>
                    <img
                      src={userAvatar}
                      alt="Profil"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  </div>
                ) : isProfile ? (
                  <User
                    size={23}
                    color={isActive ? '#E91E8C' : '#AAAAAA'}
                    fill={isActive ? 'rgba(233,30,140,0.1)' : 'none'}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                ) : (
                  <MessageCircle
                    size={23}
                    color={isActive ? '#E91E8C' : '#AAAAAA'}
                    fill={isActive ? 'rgba(233,30,140,0.1)' : 'none'}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                )}

                {/* Unread badge */}
                {isMessages && unreadCount > 0 && (
                  <span style={{
                    position: 'absolute', top: -6, right: -8,
                    background: '#E91E8C', color: '#fff',
                    borderRadius: '50%', minWidth: 18, height: 18,
                    fontSize: '0.58rem', fontWeight: 800, padding: '0 4px',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid #fff',
                    boxShadow: '0 2px 6px rgba(233,30,140,0.4)',
                  }}>
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </div>

              <span style={{
                fontSize: '10px', fontWeight: isActive ? 700 : 500,
                color: isActive ? '#E91E8C' : '#AAAAAA',
                transition: 'color 0.2s',
                letterSpacing: '0.01em',
              }}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
