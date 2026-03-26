import React, { useEffect, useState, useCallback, useRef } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";

import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { AuthPage } from "@/pages/AuthPage";
import { OnboardingPage, OnboardingData } from "@/pages/OnboardingPage";
import { ProfileSetupPage } from "@/pages/ProfileSetupPage";
import { MessagesPage } from "@/pages/MessagesPage";
import { UserProfilePage } from "@/pages/UserProfilePage";
import { CreatorPage } from "@/pages/CreatorPage";
import { MatchPage } from "@/pages/MatchPage";
import { BottomNav } from "@/components/BottomNav";
import { NotificationToast } from "@/components/NotificationToast";
import { OfflineScreen } from "@/components/OfflineScreen";
import { Creator } from "@/data/creators";
import { getBalance, addCoins, applyWelcomeBonus } from "@/lib/coins";
import { addAutoMessage, getUnreadCount } from "@/data/messages";
import { startEngagementEngine } from "@/lib/engagement";
import { useOnlineStatus } from "@/hooks/use-online";
import { Loader2 } from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

const ONBOARD_KEY = (u: string) => `privora_onboarded_${u}`;
const INBOX_UPDATE_EVENT_NAME = 'privora:inbox_update';

function AppContent() {
  const { currentUser, isLoading } = useAuth();
  const qc = useQueryClient();
  const [mounted, setMounted] = useState(false);
  const isOnline = useOnlineStatus();
  const [offlineRetry, setOfflineRetry] = useState(0);
  const [navTab, setNavTab] = useState('discover');
  const [selectedCreator, setSelectedCreator] = useState<Creator | null>(null);
  const [messageCreatorId, setMessageCreatorId] = useState<string | undefined>(undefined);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const engStopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    document.documentElement.classList.remove('dark');
    setMounted(true);
  }, []);

  // ── Global content protection ──
  useEffect(() => {
    const preventContext = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.tagName === 'IMG' || t.tagName === 'VIDEO' || t.closest('[data-protected]')) {
        e.preventDefault();
        return false;
      }
    };
    const preventKeys = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        e.preventDefault();
        document.body.style.opacity = '0';
        setTimeout(() => { document.body.style.opacity = '1'; }, 300);
        return false;
      }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && ['3','4','5','s','S'].includes(e.key)) {
        e.preventDefault(); return false;
      }
      if ((e.ctrlKey || e.metaKey) && ['s','p'].includes(e.key.toLowerCase())) {
        e.preventDefault(); return false;
      }
    };
    const preventDrag = (e: DragEvent) => {
      if ((e.target as HTMLElement).tagName === 'IMG') e.preventDefault();
    };
    document.addEventListener('contextmenu', preventContext as EventListener);
    document.addEventListener('keydown', preventKeys);
    document.addEventListener('dragstart', preventDrag);
    return () => {
      document.removeEventListener('contextmenu', preventContext as EventListener);
      document.removeEventListener('keydown', preventKeys);
      document.removeEventListener('dragstart', preventDrag);
    };
  }, []);

  // Refresh unread count from localStorage
  const refreshUnread = useCallback(() => {
    if (currentUser) {
      setUnreadCount(getUnreadCount(currentUser.username));
    }
  }, [currentUser]);

  // After login, check onboarding + initialize engagement
  useEffect(() => {
    if (!currentUser) return;
    const done = localStorage.getItem(ONBOARD_KEY(currentUser.username));
    setNeedsOnboarding(!done);
    // Apply one-time welcome bonus (clears old coins, gives fresh start)
    applyWelcomeBonus(currentUser.username, !!currentUser.isAdmin);
    getBalance(currentUser.username); // init coin balance
    refreshUnread();

    // Listen for inbox updates
    const handleInboxUpdate = () => refreshUnread();
    window.addEventListener(INBOX_UPDATE_EVENT_NAME, handleInboxUpdate);

    // Start engagement engine
    if (engStopRef.current) engStopRef.current();
    engStopRef.current = startEngagementEngine({
      username: currentUser.username,
      onInboxUpdate: () => {
        refreshUnread();
        window.dispatchEvent(new Event(INBOX_UPDATE_EVENT_NAME));
      },
      addAutoMessage: (creatorId: string, text: string, _isCoin: boolean) => {
        addAutoMessage(currentUser.username, creatorId, text);
      },
      addDailyBonus: () => {
        addCoins(currentUser.username, 20, 'Günlük giriş bonusu 🎁');
      },
    });

    return () => {
      window.removeEventListener(INBOX_UPDATE_EVENT_NAME, handleInboxUpdate);
      if (engStopRef.current) {
        engStopRef.current();
        engStopRef.current = null;
      }
    };
  }, [currentUser?.username]);

  const handleOnboardingComplete = useCallback((data: OnboardingData) => {
    if (!currentUser) return;
    localStorage.setItem(ONBOARD_KEY(currentUser.username), JSON.stringify(data));
    setNeedsOnboarding(false);
  }, [currentUser]);

  const handleSelectCreator = useCallback((creator: Creator) => {
    setSelectedCreator(creator);
  }, []);

  const handleBackFromCreator = useCallback(() => {
    setSelectedCreator(null);
  }, []);

  const handleMessageCreator = useCallback((creatorId: string) => {
    setSelectedCreator(null);
    setMessageCreatorId(creatorId);
    setNavTab('messages');
    setTimeout(refreshUnread, 100);
  }, [refreshUnread]);

  const handleNavChange = useCallback((tab: string) => {
    setNavTab(tab);
    setSelectedCreator(null);
    // Don't clear messageCreatorId so MessagesPage can deep-link on first open
    if (tab === 'messages') setTimeout(refreshUnread, 100);
  }, [refreshUnread]);

  const handleLogout = useCallback(() => {
    if (engStopRef.current) { engStopRef.current(); engStopRef.current = null; }
    setNavTab('discover');
    setSelectedCreator(null);
    setNeedsOnboarding(false);
    setUnreadCount(0);
  }, []);

  // Handle navigation from notification tap
  const handleNotifNavigate = useCallback((tab: string) => {
    setSelectedCreator(null);
    setNavTab(tab);
  }, []);

  if (!mounted || isLoading) {
    return (
      <div style={{ minHeight: '100vh', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F5EFE8' }}>
        <Loader2 style={{ width: 32, height: 32, color: '#E91E8C', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!currentUser) return <AuthPage />;

  // İnternet bağlantısı yoksa içerik gösterme
  if (!isOnline) {
    return <OfflineScreen onRetry={() => setOfflineRetry(n => n + 1)} />;
  }

  // Profil kurulumu tamamlanmamışsa (Google ile giriş yapan yeni kullanıcılar)
  if (!currentUser.profileComplete) {
    return (
      <ProfileSetupPage
        currentUser={currentUser}
        onComplete={(updatedUser) => {
          qc.setQueryData(["current-user"], updatedUser);
        }}
      />
    );
  }

  if (needsOnboarding) {
    return <OnboardingPage username={currentUser.username} onComplete={handleOnboardingComplete} />;
  }

  if (selectedCreator) {
    return (
      <CreatorPage
        creator={selectedCreator}
        onBack={handleBackFromCreator}
        onMessage={() => handleMessageCreator(selectedCreator.id)}
      />
    );
  }

  // Keep-alive: all pages stay mounted; only visibility toggled via CSS.
  // This preserves scroll position, React state (open modals, reel index, etc.)
  const pageVisible = (tab: string) => ({
    display: navTab === tab ? 'block' : 'none',
    // Ensure hidden pages don't block pointer events or consume layout
    pointerEvents: (navTab === tab ? 'auto' : 'none') as React.CSSProperties['pointerEvents'],
  });

  return (
    <div style={{ minHeight: '100vh', background: 'hsl(30, 40%, 97%)', paddingBottom: 62 }}>

      {/* ── Always-mounted pages ── */}
      <div style={pageVisible('discover')}>
        <MatchPage
          onSelectCreator={handleSelectCreator}
          onOpenMessages={(creatorId?: string) => {
            if (creatorId) {
              setMessageCreatorId(creatorId);
            }
            handleNavChange('messages');
          }}
        />
      </div>

      <div style={pageVisible('messages')}>
        <MessagesPage
          username={currentUser.username}
          onOpenCreator={handleSelectCreator}
          initialCreatorId={messageCreatorId}
          isActive={navTab === 'messages'}
        />
      </div>

      <div style={pageVisible('profile')}>
        <UserProfilePage
          onLogout={handleLogout}
          onNavigate={handleNavChange}
        />
      </div>

      <BottomNav
        activeTab={navTab}
        onChange={handleNavChange}
        unreadCount={unreadCount}
        userAvatar={`https://i.pravatar.cc/100?u=${currentUser.username}`}
      />
      <NotificationToast onNavigate={handleNotifNavigate} />
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
