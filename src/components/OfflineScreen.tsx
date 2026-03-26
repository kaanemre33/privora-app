import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { WifiOff, RefreshCw } from 'lucide-react';

interface Props {
  onRetry: () => void;
}

export function OfflineScreen({ onRetry }: Props) {
  const [spinning, setSpinning] = useState(false);

  function handleRetry() {
    setSpinning(true);
    setTimeout(() => {
      setSpinning(false);
      onRetry();
    }, 1200);
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(160deg, #0d0d1a 0%, #1a0a2e 50%, #0d0d1a 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 24px',
        textAlign: 'center',
      }}
    >
      {/* Animated icon */}
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.25, 0.8, 0.25, 1] }}
        style={{
          width: 100,
          height: 100,
          borderRadius: 32,
          background: 'rgba(233,30,140,0.15)',
          border: '1.5px solid rgba(233,30,140,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 32,
        }}
      >
        <WifiOff size={44} color="#e91e8c" strokeWidth={1.8} />
      </motion.div>

      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.45 }}
      >
        <h1
          style={{
            fontSize: '1.75rem',
            fontWeight: 800,
            color: '#ffffff',
            marginBottom: 12,
            lineHeight: 1.2,
          }}
        >
          İnternet Bağlantısı Gerekli
        </h1>

        <p
          style={{
            fontSize: '1rem',
            color: 'rgba(255,255,255,0.55)',
            marginBottom: 8,
            lineHeight: 1.6,
            maxWidth: 300,
            margin: '0 auto 8px',
          }}
        >
          Privora, içerikleri gösterebilmek için aktif bir internet bağlantısına ihtiyaç duyuyor.
        </p>

        <p
          style={{
            fontSize: '0.875rem',
            color: 'rgba(255,255,255,0.35)',
            marginBottom: 40,
          }}
        >
          Wi-Fi veya mobil veri bağlantını kontrol et
        </p>

        <button
          onClick={handleRetry}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'linear-gradient(135deg, #e91e8c 0%, #9b27af 100%)',
            border: 'none',
            borderRadius: 18,
            padding: '16px 36px',
            color: '#fff',
            fontSize: '1rem',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 8px 28px rgba(233,30,140,0.4)',
            transition: 'opacity 0.2s',
            margin: '0 auto',
          }}
        >
          <motion.div
            animate={spinning ? { rotate: 360 } : { rotate: 0 }}
            transition={{ duration: 0.9, ease: 'linear', repeat: spinning ? Infinity : 0 }}
          >
            <RefreshCw size={18} />
          </motion.div>
          Yeniden Dene
        </button>
      </motion.div>

      {/* Decorative orbs */}
      <div
        style={{
          position: 'fixed',
          top: '15%',
          left: '10%',
          width: 180,
          height: 180,
          borderRadius: '50%',
          background: 'rgba(233,30,140,0.07)',
          filter: 'blur(60px)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'fixed',
          bottom: '20%',
          right: '8%',
          width: 220,
          height: 220,
          borderRadius: '50%',
          background: 'rgba(155,39,175,0.07)',
          filter: 'blur(80px)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
