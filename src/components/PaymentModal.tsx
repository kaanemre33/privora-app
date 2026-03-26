import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CreditCard, Lock } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ContentItem } from '@/hooks/use-content';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  item: ContentItem | null;
  isLoading: boolean;
}

export function PaymentModal({ isOpen, onClose, onConfirm, item, isLoading }: PaymentModalProps) {
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [name, setName] = useState('');

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return `${v.substring(0, 2)}/${v.substring(2, 4)}`;
    }
    return v;
  };

  const isFormValid = cardNumber.length === 19 && expiry.length === 5 && cvv.length === 3 && name.length > 3;

  return (
    <AnimatePresence>
      {isOpen && item && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isLoading ? undefined : onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 w-full max-w-[480px] mx-auto bg-card border-t border-white/10 rounded-t-[32px] p-6 pb-12 z-50 shadow-2xl"
          >
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-display text-2xl font-bold">Kilidi Aç</h3>
                <p className="text-sm text-muted-foreground mt-1">Özel içeriği görüntülemek için ödeme yapın</p>
              </div>
              <button 
                onClick={onClose} 
                disabled={isLoading}
                className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-secondary/50 rounded-2xl p-4 flex items-center gap-4 mb-6 border border-white/5">
              <div className="w-16 h-16 rounded-xl bg-background flex items-center justify-center flex-shrink-0">
                <Lock className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-sm line-clamp-1">{item.title}</h4>
                <p className="text-xs text-muted-foreground capitalize">{item.type === 'photo' ? 'Fotoğraf İçeriği' : 'Yazı İçeriği'}</p>
              </div>
              <div className="font-display font-bold text-xl text-primary">
                🪙 {(item as any).price || 50} Jeton
              </div>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); if(isFormValid) onConfirm(); }} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground ml-1">Kart Üzerindeki İsim</label>
                <Input 
                  placeholder="Luna Yıldız" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground ml-1">Kart Numarası</label>
                <div className="relative">
                  <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                  <Input 
                    className="pl-12 font-mono" 
                    placeholder="0000 0000 0000 0000" 
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground ml-1">Son Kullanma (AA/YY)</label>
                  <Input 
                    placeholder="12/25" 
                    maxLength={5}
                    className="font-mono"
                    value={expiry}
                    onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                    disabled={isLoading}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground ml-1">CVV</label>
                  <Input 
                    type="password" 
                    placeholder="•••" 
                    maxLength={3}
                    className="font-mono text-center"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/[^0-9]/g, ''))}
                    disabled={isLoading}
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full mt-6 h-14 text-lg rounded-2xl" 
                disabled={!isFormValid || isLoading}
                isLoading={isLoading}
              >
                {isLoading ? 'İşleniyor...' : `₺29.99 Ödeme Yap`}
              </Button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
