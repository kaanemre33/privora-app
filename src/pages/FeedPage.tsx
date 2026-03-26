import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence, useMotionValue, useTransform } from 'framer-motion';
import {
  Heart, MessageCircle, Bookmark, Send, Search, MoreHorizontal,
  Lock, Camera, Video, Plus, Sparkles, X, Play, Pause,
  ChevronDown, AtSign, MapPin,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { spendCoins, getBalance, addCoins, COIN_PACKAGES } from '@/lib/coins';
import {
  FeedPost, FeedComment, PriceTier, PostType,
  getMergedFeed, addUserPost, addComment, getPostComments,
  toggleLike, isLiked, toggleSave, isSaved,
  unlockContent, isUnlocked, timeAgo,
  getBotPosts,
} from '@/data/feedStore';

/* ─── Helpers ─── */
function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}
function genId(): string { return `${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }

const PRICE_TIERS: PriceTier[] = [10, 50, 100, 500];
function tierLabel(p: PriceTier) {
  return p === 10 ? 'Düşük' : p === 50 ? 'Orta' : p === 100 ? 'Premium' : 'VIP';
}
function tierColor(p: PriceTier) {
  return p === 10 ? '#9b27af' : p === 50 ? '#e91e8c' : p === 100 ? '#f59e0b' : '#22c55e';
}

/* ─── Story data model ─────────────────────────────────────────────── */
interface StorySlide {
  mediaUrl: string;
  caption?: string;
}
interface StoryGroup {
  id: string;
  authorName: string;
  authorHandle: string;
  avatarUrl: string;
  slides: StorySlide[];
}

const BOT_STORY_DEFS = [
  {name:'Zeynep',handle:'zeyneparslan',seed:11},
  {name:'Selin', handle:'selincelik',  seed:27},
  {name:'Elif',  handle:'elifkaya',    seed:55},
  {name:'Ayşe',  handle:'ayseyilmaz',  seed:34},
  {name:'Ceren', handle:'cerendemir',  seed:72},
  {name:'Merve', handle:'mervecan',    seed:18},
  {name:'Burcu', handle:'burcuaydın',  seed:45},
  {name:'Tuğçe', handle:'tugcesahin',  seed:83},
  {name:'Naz',   handle:'nazpolat',    seed:60},
  {name:'Lara',  handle:'larademır',   seed:90},
];

const STORY_CAPTIONS = [
  'Bugün çok güzel bir gün 🌸', 'Herkese iyi günler ☀️', 'Yeni içerik geliyor yakında 💜',
  'Sizinle paylaşmaktan mutluyum 💕', 'Bugün neler yapıyorsunuz? 🌙', 'Mutlu Cuma 🎉',
  'Kahve saati ☕', 'Güneşli bir gün 🌞', 'Hazır mısınız? 🎬',
];

function makeBotGroups(): StoryGroup[] {
  return BOT_STORY_DEFS.map((def, i) => ({
    id: `bot_${def.handle}`,
    authorName: def.name,
    authorHandle: def.handle,
    avatarUrl: `https://randomuser.me/api/portraits/women/${(def.seed % 99) + 1}.jpg`,
    slides: [
      { mediaUrl: `https://picsum.photos/seed/story${def.seed}a/480/854`,
        caption: STORY_CAPTIONS[i % STORY_CAPTIONS.length] },
      { mediaUrl: `https://picsum.photos/seed/story${def.seed}b/480/854`,
        caption: 'Premium içeriklerime göz at 💎' },
      { mediaUrl: `https://picsum.photos/seed/story${def.seed}c/480/854`,
        caption: '✨ ' + def.name },
    ],
  }));
}

/* ─── Story Viewer ──────────────────────────────────────────────────── */
const SLIDE_DURATION = 4000; // ms per slide

function StoryViewer({ groups, startGroupIdx, onClose, onViewed }: {
  groups: StoryGroup[];
  startGroupIdx: number;
  onClose: () => void;
  onViewed: (groupId: string) => void;
}) {
  const [groupIdx, setGroupIdx] = useState(startGroupIdx);
  const [slideIdx, setSlideIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const rafRef = useRef<number>(0);
  const startRef = useRef(Date.now());

  const y = useMotionValue(0);
  const overlayOpacity = useTransform(y, [0, 180], [1, 0]);
  const scale = useTransform(y, [0, 180], [1, 0.88]);

  const group = groups[groupIdx] ?? null;
  const slide = group?.slides[slideIdx] ?? null;
  const totalSlides = group?.slides.length ?? 1;

  // Mark viewed when group changes
  useEffect(() => {
    if (group) onViewed(group.id);
  }, [groupIdx]);

  // Reset slide index when group changes
  useEffect(() => {
    setSlideIdx(0);
    setProgress(0);
    setImgErr(false);
    startRef.current = Date.now();
  }, [groupIdx]);

  // Reset progress when slide changes
  useEffect(() => {
    setProgress(0);
    setImgErr(false);
    startRef.current = Date.now();
  }, [slideIdx]);

  // Auto-advance via rAF
  useEffect(() => {
    if (paused || !slide) return;
    const tick = () => {
      const elapsed = Date.now() - startRef.current;
      const pct = Math.min(100, (elapsed / SLIDE_DURATION) * 100);
      setProgress(pct);
      if (elapsed < SLIDE_DURATION) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        goNext();
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [slideIdx, groupIdx, paused]);

  const goNext = useCallback(() => {
    if (slideIdx < totalSlides - 1) {
      setSlideIdx(i => i + 1);
    } else if (groupIdx < groups.length - 1) {
      setGroupIdx(i => i + 1);
    } else {
      onClose();
    }
  }, [slideIdx, totalSlides, groupIdx, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (slideIdx > 0) {
      setSlideIdx(i => i - 1);
    } else if (groupIdx > 0) {
      setGroupIdx(i => i - 1);
    }
  }, [slideIdx, groupIdx]);

  if (!group || !slide) return null;

  const fallbackBg = `linear-gradient(135deg, #2d0a4e 0%, #1a0030 50%, #0d0020 100%)`;

  return (
    <motion.div
      style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        y, opacity: overlayOpacity, scale,
        background: '#000',
        touchAction: 'none',
      }}
      drag="y"
      dragConstraints={{ top: 0, bottom: 0 }}
      dragElastic={{ top: 0, bottom: 0.4 }}
      onDragEnd={(_, info) => {
        if (info.offset.y > 100) onClose();
        else y.set(0);
      }}
    >
      {/* Background image */}
      {slide.mediaUrl && !imgErr ? (
        <img
          src={slide.mediaUrl}
          alt=""
          onError={() => setImgErr(true)}
          style={{
            position: 'absolute', inset: 0,
            width: '100%', height: '100%',
            objectFit: 'cover',
            pointerEvents: 'none',
            userSelect: 'none',
          } as React.CSSProperties}
          draggable={false}
        />
      ) : (
        <div style={{ position: 'absolute', inset: 0, background: fallbackBg }} />
      )}

      {/* Dark overlay gradient */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.55) 0%, transparent 28%, transparent 68%, rgba(0,0,0,0.72) 100%)',
        pointerEvents: 'none',
      }} />

      {/* ── Top HUD ── */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
        padding: '12px 14px 0',
      }}>
        {/* Progress bars */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
          {Array.from({ length: totalSlides }).map((_, i) => (
            <div key={i} style={{
              flex: 1, height: 3, borderRadius: 2,
              background: 'rgba(255,255,255,0.28)', overflow: 'hidden',
            }}>
              <motion.div style={{
                height: '100%', borderRadius: 2,
                background: '#fff',
                width: i < slideIdx ? '100%' : i === slideIdx ? `${progress}%` : '0%',
                transition: i === slideIdx ? 'none' : 'width 0s',
              }} />
            </div>
          ))}
        </div>

        {/* Author row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: '50%', overflow: 'hidden',
              border: '2px solid rgba(255,255,255,0.6)', flexShrink: 0,
            }}>
              <img src={group.avatarUrl} alt={group.authorName}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: '0.88rem', lineHeight: 1.2 }}>
                {group.authorName}
              </div>
              <div style={{ color: 'rgba(255,255,255,0.55)', fontSize: '0.68rem' }}>
                @{group.authorHandle}
              </div>
            </div>
          </div>

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: '50%', width: 34, height: 34,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', flexShrink: 0,
            }}
          >
            <X size={16} color="#fff" />
          </button>
        </div>
      </div>

      {/* ── Tap zones (left = prev, right = next) ── */}
      <div style={{
        position: 'absolute', inset: 0, display: 'flex', zIndex: 5,
        top: 100, // below HUD
      }}>
        <div
          style={{ flex: '0 0 35%', height: '100%', cursor: 'pointer' }}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => { setPaused(false); goPrev(); }}
        />
        <div
          style={{ flex: 1, height: '100%', cursor: 'pointer' }}
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => { setPaused(false); goNext(); }}
        />
      </div>

      {/* ── Caption ── */}
      {slide.caption && (
        <div style={{
          position: 'absolute', bottom: 48, left: 0, right: 0, zIndex: 10,
          padding: '0 20px', textAlign: 'center',
        }}>
          <p style={{
            color: '#fff', fontWeight: 700, fontSize: '0.92rem',
            textShadow: '0 1px 12px rgba(0,0,0,0.9)',
            margin: 0, lineHeight: 1.5,
          }}>
            {slide.caption}
          </p>
        </div>
      )}

      {/* ── Swipe down hint ── */}
      <div style={{
        position: 'absolute', bottom: 14, left: 0, right: 0, zIndex: 10,
        textAlign: 'center', pointerEvents: 'none',
      }}>
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.65rem', fontWeight: 600 }}>
          ↓ Kapatmak için aşağı kaydır
        </span>
      </div>
    </motion.div>
  );
}

/* ─── Story Bar ────────────────────────────────────────────────────── */
function StoryBar({ currentDisplayName, currentAvatarUrl, userStories }: {
  currentDisplayName: string;
  currentAvatarUrl: string;
  userStories: FeedPost[];
}) {
  const [viewed, setViewed] = useState<Set<string>>(new Set());
  const [openGroupIdx, setOpenGroupIdx] = useState<number | null>(null);

  // Build story groups: user stories first, then bots
  const groups: StoryGroup[] = [
    ...userStories.map(s => ({
      id: `user_${s.id}`,
      authorName: s.author.displayName,
      authorHandle: s.author.username,
      avatarUrl: s.author.avatarUrl || '',
      slides: [{
        mediaUrl: s.mediaUrl || `https://picsum.photos/seed/userstory${s.ts % 9999}/480/854`,
        caption: s.caption || undefined,
      }],
    })),
    ...makeBotGroups(),
  ];

  const handleOpen = (idx: number) => {
    setOpenGroupIdx(idx);
  };

  const handleViewed = (groupId: string) => {
    setViewed(prev => new Set([...prev, groupId]));
  };

  return (
    <>
      <div style={{
        display:'flex', gap:14, padding:'12px 16px',
        overflowX:'auto', scrollbarWidth:'none',
        borderBottom:'1px solid rgba(255,255,255,0.06)',
      }}>
        {/* My story (add button) */}
        <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,flexShrink:0}}>
          <div style={{position:'relative'}}>
            <div style={{
              width:56,height:56,borderRadius:'50%',overflow:'hidden',
              border:'2px solid rgba(255,255,255,0.15)',
            }}>
              {currentAvatarUrl
                ? <img src={currentAvatarUrl} alt="me" style={{width:'100%',height:'100%',objectFit:'cover'}} />
                : <div style={{width:'100%',height:'100%',background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
                    display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',fontWeight:900,color:'#fff'}}>
                    {currentDisplayName[0]}
                  </div>
              }
            </div>
            <div style={{
              position:'absolute',bottom:-2,right:-2,width:20,height:20,borderRadius:'50%',
              background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
              border:'2px solid #080010',
              display:'flex',alignItems:'center',justifyContent:'center',
            }}>
              <Plus size={11} color="#fff" />
            </div>
          </div>
          <span style={{fontSize:'0.62rem',color:'rgba(255,255,255,0.6)',fontWeight:600}}>Hikayem</span>
        </div>

        {/* Story bubbles */}
        {groups.map((group, i) => {
          const isViewed = viewed.has(group.id);
          return (
            <div key={group.id}
              onClick={() => handleOpen(i)}
              style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5,flexShrink:0,cursor:'pointer'}}>
              <div style={{
                padding: 2.5, borderRadius: '50%',
                background: isViewed
                  ? 'rgba(255,255,255,0.1)'
                  : 'linear-gradient(135deg,#e91e8c,#7c3aed,#e91e8c)',
                transition: 'background 0.3s',
              }}>
                <div style={{width:52,height:52,borderRadius:'50%',overflow:'hidden',border:'2.5px solid #080010'}}>
                  {group.avatarUrl ? (
                    <img src={group.avatarUrl} alt={group.authorName}
                      style={{width:'100%',height:'100%',objectFit:'cover'}} />
                  ) : (
                    <div style={{
                      width:'100%',height:'100%',
                      background:'linear-gradient(135deg,#9b27af,#e91e8c)',
                      display:'flex',alignItems:'center',justifyContent:'center',
                      color:'#fff',fontWeight:900,fontSize:'1.1rem',
                    }}>
                      {group.authorName[0]}
                    </div>
                  )}
                </div>
              </div>
              <span style={{
                fontSize:'0.62rem',
                color: isViewed ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.75)',
                fontWeight: isViewed ? 400 : 600,
                maxWidth:56,textAlign:'center',
                overflow:'hidden',whiteSpace:'nowrap',textOverflow:'ellipsis',
                transition:'color 0.3s',
              }}>
                {group.authorName.split(' ')[0]}
              </span>
            </div>
          );
        })}
      </div>

      {/* Story Viewer */}
      <AnimatePresence>
        {openGroupIdx !== null && (
          <StoryViewer
            key={openGroupIdx}
            groups={groups}
            startGroupIdx={openGroupIdx}
            onClose={() => setOpenGroupIdx(null)}
            onViewed={handleViewed}
          />
        )}
      </AnimatePresence>
    </>
  );
}

/* ─── Comments Sheet ───────────────────────────────────────────────── */
function CommentsSheet({ post, username, displayName, onClose }: {
  post: FeedPost; username: string; displayName: string; onClose: () => void;
}) {
  const [text, setText] = useState('');
  const [comments, setComments] = useState<FeedComment[]>([
    ...post.comments,
    ...getPostComments(post.id),
  ]);

  const submit = () => {
    const t = text.trim();
    if (!t || !username) return;
    const c: FeedComment = { id: genId(), username, displayName, text: t, ts: Date.now() };
    addComment(post.id, c);
    setComments(prev => [...prev, c]);
    setText('');
  };

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
      style={{position:'fixed',inset:0,zIndex:9000,background:'rgba(0,0,0,0.7)',backdropFilter:'blur(8px)'}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <motion.div initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}}
        transition={{type:'spring',damping:30,stiffness:300}}
        style={{
          position:'absolute',bottom:0,left:0,right:0,maxHeight:'75vh',
          background:'#12001f',borderRadius:'22px 22px 0 0',
          border:'1px solid rgba(255,255,255,0.08)',
          display:'flex',flexDirection:'column',
        }}>
        {/* Handle */}
        <div style={{padding:'14px 20px',borderBottom:'1px solid rgba(255,255,255,0.07)',flexShrink:0}}>
          <div style={{width:36,height:4,background:'rgba(255,255,255,0.18)',borderRadius:2,margin:'0 auto 12px'}} />
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <h3 style={{color:'#fff',fontWeight:800,fontSize:'1rem',margin:0}}>
              Yorumlar <span style={{color:'rgba(255,255,255,0.35)',fontWeight:400,fontSize:'0.85rem'}}>({comments.length})</span>
            </h3>
            <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,0.5)'}}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Comments list */}
        <div style={{flex:1,overflowY:'auto',padding:'14px 16px',display:'flex',flexDirection:'column',gap:14}}>
          {comments.length === 0 && (
            <div style={{textAlign:'center',color:'rgba(255,255,255,0.3)',padding:'30px 0',fontSize:'0.85rem'}}>
              Henüz yorum yok. İlk yorumu sen yap!
            </div>
          )}
          {comments.map(c => (
            <div key={c.id} style={{display:'flex',gap:10}}>
              <div style={{width:32,height:32,borderRadius:'50%',background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
                display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                fontSize:'0.75rem',fontWeight:900,color:'#fff'}}>
                {c.displayName[0]}
              </div>
              <div style={{flex:1}}>
                <div style={{display:'flex',alignItems:'baseline',gap:6}}>
                  <span style={{color:'#fff',fontWeight:800,fontSize:'0.82rem'}}>{c.displayName}</span>
                  <span style={{color:'rgba(255,255,255,0.3)',fontSize:'0.68rem'}}>{timeAgo(c.ts)}</span>
                </div>
                <p style={{color:'rgba(255,255,255,0.75)',fontSize:'0.85rem',margin:'3px 0 0',lineHeight:1.4}}>
                  {c.text}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Input */}
        <div style={{padding:'12px 16px 28px',borderTop:'1px solid rgba(255,255,255,0.07)',flexShrink:0}}>
          <div style={{display:'flex',gap:10,alignItems:'center'}}>
            <div style={{width:34,height:34,borderRadius:'50%',background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
              display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,fontSize:'0.8rem',fontWeight:900,color:'#fff'}}>
              {displayName?.[0] || '?'}
            </div>
            <input
              value={text} onChange={e=>setText(e.target.value.slice(0,200))}
              onKeyDown={e=>{if(e.key==='Enter')submit();}}
              placeholder="Yorum ekle..."
              style={{flex:1,background:'rgba(255,255,255,0.07)',border:'1px solid rgba(255,255,255,0.1)',
                borderRadius:20,padding:'10px 14px',color:'#fff',fontSize:'0.85rem',outline:'none'}}
            />
            <button onClick={submit} disabled={!text.trim()}
              style={{
                background:text.trim()?'linear-gradient(135deg,#e91e8c,#7c3aed)':'rgba(255,255,255,0.1)',
                border:'none',borderRadius:'50%',width:36,height:36,
                display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',flexShrink:0,
              }}>
              <Send size={15} color="#fff" />
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ─── Create Post Modal ────────────────────────────────────────────── */
function CreatePostModal({ username, displayName, avatarUrl, onClose, onPost }: {
  username: string; displayName: string; avatarUrl: string;
  onClose: () => void; onPost: (post: FeedPost) => void;
}) {
  const [type, setType] = useState<PostType>('photo');
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [lockIt, setLockIt] = useState(false);
  const [price, setPrice] = useState<PriceTier>(10);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setMediaPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePost = () => {
    if (!caption.trim() && !mediaPreview) return;
    setPosting(true);
    const post: FeedPost = {
      id: genId(),
      author: { username, displayName, avatarUrl, verified: false },
      type,
      mediaUrl: mediaPreview || undefined,
      caption: caption.trim(),
      likes: [], comments: [], unlockedBy: [],
      locked: lockIt && type !== 'story',
      price: lockIt && type !== 'story' ? price : null,
      ts: Date.now(),
      isBot: false,
      views: 0,
    };
    addUserPost(post);
    onPost(post);
    setTimeout(onClose, 300);
  };

  return (
    <motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
      style={{position:'fixed',inset:0,zIndex:9999,background:'rgba(0,0,0,0.88)',backdropFilter:'blur(14px)',
        display:'flex',alignItems:'flex-end',justifyContent:'center'}}
      onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
      <motion.div initial={{y:'100%'}} animate={{y:0}} exit={{y:'100%'}}
        transition={{type:'spring',damping:28,stiffness:280}}
        style={{background:'#12001f',borderRadius:'22px 22px 0 0',padding:'20px 18px 44px',
          width:'100%',maxWidth:480,border:'1px solid rgba(233,30,140,0.2)',
          maxHeight:'90vh',overflowY:'auto'}}>

        <div style={{width:36,height:4,background:'rgba(255,255,255,0.18)',borderRadius:2,margin:'0 auto 16px'}} />

        {/* Header */}
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18}}>
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <div style={{width:36,height:36,borderRadius:'50%',overflow:'hidden',
              background:'linear-gradient(135deg,#e91e8c,#7c3aed)',flexShrink:0}}>
              {avatarUrl
                ? <img src={avatarUrl} alt="me" style={{width:'100%',height:'100%',objectFit:'cover'}} />
                : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',
                    justifyContent:'center',fontSize:'0.9rem',fontWeight:900,color:'#fff'}}>{displayName[0]}</div>
              }
            </div>
            <span style={{color:'#fff',fontWeight:800,fontSize:'0.92rem'}}>{displayName}</span>
          </div>
          <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,0.4)',fontSize:'1.3rem'}}>✕</button>
        </div>

        {/* Type selector */}
        <div style={{display:'flex',gap:8,marginBottom:16}}>
          {(['photo','video','story'] as PostType[]).map(t=>(
            <button key={t} onClick={()=>setType(t)} style={{
              flex:1,padding:'9px 0',borderRadius:10,border:'none',fontWeight:700,fontSize:'0.78rem',cursor:'pointer',
              background:type===t?'linear-gradient(135deg,#e91e8c,#7c3aed)':'rgba(255,255,255,0.07)',
              color:type===t?'#fff':'rgba(255,255,255,0.45)',
            }}>
              {t==='photo'?'📷 Fotoğraf':t==='video'?'🎬 Video':'💫 Hikaye'}
            </button>
          ))}
        </div>

        {/* Caption first */}
        <textarea
          value={caption} onChange={e=>setCaption(e.target.value.slice(0,300))}
          placeholder={type==='story'?'Hikayene ne yazalım?':'Ne paylaşmak istiyorsun?'}
          rows={type==='story'?4:2}
          style={{width:'100%',boxSizing:'border-box',padding:'10px 12px',marginBottom:12,
            background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.12)',
            borderRadius:10,color:'#fff',fontSize:'0.88rem',outline:'none',resize:'none',fontFamily:'inherit'}}
        />
        <div style={{textAlign:'right',color:'rgba(255,255,255,0.25)',fontSize:'0.68rem',marginBottom:12,marginTop:-10}}>
          {caption.length}/300
        </div>

        {/* Upload area (not for text-only stories) */}
        {type !== 'story' && (
          <>
            <input ref={fileRef} type="file"
              accept={type==='video'?'video/*,image/*':'image/*'}
              style={{display:'none'}} onChange={handleFile} />
            <div onClick={()=>fileRef.current?.click()}
              style={{
                width:'100%',aspectRatio:'4/3',borderRadius:14,
                border:'1.5px dashed rgba(233,30,140,0.4)',
                background:mediaPreview?'transparent':'rgba(233,30,140,0.04)',
                display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',
                cursor:'pointer',overflow:'hidden',marginBottom:14,position:'relative',
              }}>
              {mediaPreview
                ? <img src={mediaPreview} alt="preview" style={{width:'100%',height:'100%',objectFit:'cover'}} />
                : <>
                    {type==='video'?<Video size={30} color="rgba(233,30,140,0.5)" />:<Camera size={30} color="rgba(233,30,140,0.5)" />}
                    <span style={{color:'rgba(255,255,255,0.35)',fontSize:'0.82rem',marginTop:8}}>
                      {type==='video'?'Video veya kapak fotoğrafı seç':'Fotoğraf seç'}
                    </span>
                    <span style={{color:'rgba(255,255,255,0.2)',fontSize:'0.7rem',marginTop:4}}>JPG, PNG, MP4 · Max 50MB</span>
                  </>
              }
              {mediaPreview && (
                <button onClick={e=>{e.stopPropagation();setMediaPreview(null);}}
                  style={{position:'absolute',top:8,right:8,background:'rgba(0,0,0,0.6)',border:'none',
                    borderRadius:'50%',width:26,height:26,color:'#fff',cursor:'pointer',
                    display:'flex',alignItems:'center',justifyContent:'center'}}>
                  <X size={14} />
                </button>
              )}
            </div>
          </>
        )}

        {/* Lock toggle (not for stories) */}
        {type !== 'story' && (
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',
            background:'rgba(255,255,255,0.04)',borderRadius:12,padding:'12px 14px',marginBottom:12}}>
            <div>
              <div style={{color:'#fff',fontWeight:700,fontSize:'0.85rem',display:'flex',alignItems:'center',gap:6}}>
                <Lock size={14} /> Kilitli İçerik
              </div>
              <div style={{color:'rgba(255,255,255,0.35)',fontSize:'0.72rem',marginTop:2}}>Aboneler jeton ile açar</div>
            </div>
            <div onClick={()=>setLockIt(v=>!v)}
              style={{width:44,height:24,borderRadius:12,cursor:'pointer',transition:'all 0.2s',
                background:lockIt?'linear-gradient(135deg,#e91e8c,#7c3aed)':'rgba(255,255,255,0.15)',
                position:'relative',flexShrink:0}}>
              <div style={{position:'absolute',top:3,left:lockIt?20:3,width:18,height:18,borderRadius:'50%',
                background:'#fff',transition:'left 0.2s',boxShadow:'0 1px 4px rgba(0,0,0,0.4)'}} />
            </div>
          </div>
        )}

        {/* Price picker */}
        {lockIt && type !== 'story' && (
          <div style={{marginBottom:14}}>
            <div style={{color:'rgba(255,255,255,0.45)',fontSize:'0.72rem',fontWeight:700,textTransform:'uppercase',
              letterSpacing:'0.08em',marginBottom:8}}>Fiyat Kademesi</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:6}}>
              {PRICE_TIERS.map(p=>(
                <button key={p} onClick={()=>setPrice(p)} style={{
                  padding:'10px 0',borderRadius:10,border:'2px solid',
                  borderColor:price===p?tierColor(p):'rgba(255,255,255,0.1)',
                  background:price===p?`${tierColor(p)}20`:'rgba(255,255,255,0.04)',
                  cursor:'pointer',transition:'all 0.15s',
                }}>
                  <div style={{color:price===p?tierColor(p):'rgba(255,255,255,0.55)',fontWeight:900,fontSize:'0.85rem'}}>
                    {p}
                  </div>
                  <div style={{color:'rgba(255,255,255,0.35)',fontSize:'0.6rem',marginTop:2}}>{tierLabel(p)}</div>
                  <div style={{color:'rgba(255,255,255,0.2)',fontSize:'0.58rem'}}>🪙 jeton</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <motion.button whileTap={{scale:0.97}} onClick={handlePost}
          disabled={posting || (!caption.trim() && !mediaPreview)}
          style={{
            width:'100%',padding:'14px',borderRadius:12,border:'none',cursor:'pointer',fontWeight:800,fontSize:'0.95rem',
            background:(!caption.trim()&&!mediaPreview)?'rgba(255,255,255,0.1)':'linear-gradient(135deg,#e91e8c,#7c3aed)',
            color:'#fff',boxShadow:(!caption.trim()&&!mediaPreview)?'none':'0 6px 24px rgba(233,30,140,0.4)',
          }}>
          <Sparkles size={14} style={{marginRight:6,verticalAlign:'middle'}} />
          {posting ? 'Paylaşılıyor...' : type==='story'?'Hikayeyi Paylaş':'Gönderiyi Paylaş'}
        </motion.button>
      </motion.div>
    </motion.div>
  );
}

/* ─── Insufficient Jeton Sheet ─────────────────────────────────────── */
function InsufficientJetonSheet({
  needed, current, username, creatorName,
  onSuccess, onClose,
}: {
  needed: number; current: number; username: string; creatorName: string;
  onSuccess: () => void; onClose: () => void;
}) {
  const [balance, setBalance] = useState(current);
  const [purchased, setPurchased] = useState<string | null>(null);
  const [buying, setBuying] = useState(false);
  const deficit = Math.max(0, needed - balance);
  const pct = Math.min(100, Math.round((balance / needed) * 100));

  const handleBuy = (pkg: (typeof COIN_PACKAGES)[number]) => {
    if (buying) return;
    setBuying(true);
    const total = pkg.coins + pkg.bonus;
    addCoins(username, total, `Paket: ${pkg.label} (${pkg.coins}+${pkg.bonus} bonus)`);
    const newBal = getBalance(username);
    setTimeout(() => {
      setBalance(newBal);
      setPurchased(pkg.id);
      setBuying(false);
      if (newBal >= needed) {
        setTimeout(() => { onSuccess(); }, 650);
      }
    }, 400);
  };

  return (
    <AnimatePresence>
      <motion.div
        key="jeton-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
        }}
      >
        <motion.div
          key="jeton-sheet"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 340 }}
          onClick={e => e.stopPropagation()}
          style={{
            width: '100%', maxWidth: 480,
            background: 'linear-gradient(180deg,#1a0a2e 0%,#0d0d1a 100%)',
            borderRadius: '24px 24px 0 0',
            border: '1px solid rgba(233,30,140,0.25)',
            borderBottom: 'none',
            padding: '0 0 32px',
            boxShadow: '0 -24px 80px rgba(233,30,140,0.18)',
          }}
        >
          {/* Drag handle */}
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 12, marginBottom: 4 }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.18)' }} />
          </div>

          {/* Header */}
          <div style={{ padding: '20px 24px 0', textAlign: 'center' }}>
            {/* Lock ring */}
            <motion.div
              animate={{ scale: [1, 1.08, 1], boxShadow: ['0 0 0px #e91e8c', '0 0 28px #e91e8c88', '0 0 0px #e91e8c'] }}
              transition={{ repeat: Infinity, duration: 2.2 }}
              style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'linear-gradient(135deg,#2d0a4e,#1a0530)',
                border: '2.5px solid #e91e8c',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 14,
              }}
            >
              <Lock size={28} color="#e91e8c" />
            </motion.div>

            <h3 style={{ margin: 0, color: '#fff', fontWeight: 900, fontSize: '1.15rem', letterSpacing: '-0.01em' }}>
              Yetersiz Jeton
            </h3>
            <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.45)', fontSize: '0.82rem' }}>
              @{creatorName} içeriğini açmak için{' '}
              <span style={{ color: '#e91e8c', fontWeight: 800 }}>{needed} 🪙</span> gerekiyor
            </p>
          </div>

          {/* Balance progress bar */}
          <div style={{ padding: '20px 24px 0' }}>
            <div style={{
              background: 'rgba(255,255,255,0.06)', borderRadius: 12,
              padding: '14px 16px',
              border: '1px solid rgba(255,255,255,0.08)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', fontWeight: 600 }}>Mevcut bakiye</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: '0.78rem' }}>🪙</span>
                  <span style={{
                    color: balance >= needed ? '#22c55e' : '#e91e8c',
                    fontWeight: 900, fontSize: '1rem',
                    transition: 'color 0.3s',
                  }}>
                    {balance.toLocaleString()}
                  </span>
                  <span style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.75rem' }}>/ {needed}</span>
                </div>
              </div>
              {/* Progress bar */}
              <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, overflow: 'hidden' }}>
                <motion.div
                  animate={{ width: `${pct}%` }}
                  transition={{ type: 'spring', damping: 20 }}
                  style={{
                    height: '100%', borderRadius: 4,
                    background: balance >= needed
                      ? 'linear-gradient(90deg,#22c55e,#16a34a)'
                      : 'linear-gradient(90deg,#7c3aed,#e91e8c)',
                  }}
                />
              </div>
              {deficit > 0 && (
                <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,0.35)', fontSize: '0.72rem', textAlign: 'right' }}>
                  {deficit} jeton daha gerekiyor
                </p>
              )}
              {balance >= needed && (
                <motion.p
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ margin: '8px 0 0', color: '#22c55e', fontSize: '0.78rem', fontWeight: 700, textAlign: 'center' }}
                >
                  ✓ Yeterli bakiye — içerik açılıyor...
                </motion.p>
              )}
            </div>
          </div>

          {/* Jeton packages */}
          <div style={{ padding: '18px 24px 0' }}>
            <p style={{ margin: '0 0 12px', color: 'rgba(255,255,255,0.4)', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Hızlı Jeton Al
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {COIN_PACKAGES.map(pkg => {
                const total = pkg.coins + pkg.bonus;
                const isBest = total >= deficit && COIN_PACKAGES.filter(p => p.coins + p.bonus >= deficit)[0]?.id === pkg.id;
                const isPurchased = purchased === pkg.id;
                return (
                  <motion.button
                    key={pkg.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => handleBuy(pkg)}
                    disabled={buying}
                    style={{
                      background: isPurchased
                        ? 'linear-gradient(135deg,#22c55e22,#16a34a22)'
                        : isBest
                        ? `linear-gradient(135deg,${pkg.color}22,${pkg.color}11)`
                        : 'rgba(255,255,255,0.04)',
                      border: isPurchased
                        ? '1.5px solid #22c55e'
                        : isBest
                        ? `1.5px solid ${pkg.color}`
                        : '1.5px solid rgba(255,255,255,0.08)',
                      borderRadius: 14, padding: '12px 10px',
                      cursor: buying ? 'not-allowed' : 'pointer',
                      position: 'relative', textAlign: 'center',
                      transition: 'all 0.25s',
                    }}
                  >
                    {isBest && !isPurchased && (
                      <span style={{
                        position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)',
                        background: pkg.color, color: '#fff', fontSize: '0.6rem', fontWeight: 900,
                        padding: '2px 8px', borderRadius: 8, whiteSpace: 'nowrap',
                      }}>
                        ÖNERİLEN
                      </span>
                    )}
                    {isPurchased && (
                      <span style={{
                        position: 'absolute', top: -9, left: '50%', transform: 'translateX(-50%)',
                        background: '#22c55e', color: '#fff', fontSize: '0.6rem', fontWeight: 900,
                        padding: '2px 8px', borderRadius: 8,
                      }}>
                        ✓ ALINDI
                      </span>
                    )}
                    <div style={{ fontSize: '0.82rem', fontWeight: 900, color: isPurchased ? '#22c55e' : (isBest ? pkg.color : '#fff'), marginBottom: 2 }}>
                      🪙 {total.toLocaleString()}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: 'rgba(255,255,255,0.4)', fontWeight: 600 }}>
                      {pkg.label}
                      {pkg.bonus > 0 && (
                        <span style={{ color: '#22c55e', marginLeft: 4 }}>+{pkg.bonus} bonus</span>
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div style={{ padding: '18px 24px 0', display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
            <p style={{ margin: 0, color: 'rgba(255,255,255,0.25)', fontSize: '0.7rem', textAlign: 'center' }}>
              💡 Tüm paket seçenekleri için Profil → Jeton Al sayfasını ziyaret et
            </p>
            <button
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 12, padding: '10px 32px', color: 'rgba(255,255,255,0.45)',
                fontSize: '0.82rem', fontWeight: 600, cursor: 'pointer',
              }}
            >
              Vazgeç
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ─── Post Card ────────────────────────────────────────────────────── */
function PostCard({ post, username, displayName, onCommentOpen }: {
  post: FeedPost; username: string; displayName: string;
  onCommentOpen: (post: FeedPost) => void;
}) {
  const [liked, setLiked] = useState(() => isLiked(post.id, username));
  const [likeCount, setLikeCount] = useState(post.likes.length + (post.isBot ? Math.floor(100 + parseInt(post.id.replace(/\D/g,'').slice(0,4)||'1') % 50000) : 0));
  const [saved, setSavedState] = useState(() => isSaved(post.id, username));
  const [unlocked, setUnlocked] = useState(() =>
    !post.locked || post.author.username === username || isUnlocked(post.id, username)
  );
  const [doubleTap, setDoubleTap] = useState(false);
  const [showJetonSheet, setShowJetonSheet] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showMenu, setShowMenu] = useState(false);

  const commentCount = post.comments.length + getPostComments(post.id).length;

  // Fake video progress
  useEffect(() => {
    if (!playing) return;
    setProgress(0);
    const dur = post.videoDuration || 30;
    const interval = setInterval(() => {
      setProgress(p => { if (p >= 100) { clearInterval(interval); setPlaying(false); return 0; } return p + (100 / (dur * 10)); });
    }, 100);
    return () => clearInterval(interval);
  }, [playing, post.videoDuration]);

  const handleLike = () => {
    const nowLiked = toggleLike(post.id, username);
    setLiked(nowLiked);
    setLikeCount(c => nowLiked ? c + 1 : c - 1);
  };

  const handleDoubleTap = () => {
    if (!unlocked) return;
    if (!liked) { handleLike(); }
    setDoubleTap(true);
    setTimeout(() => setDoubleTap(false), 800);
  };

  const handleSave = () => {
    const nowSaved = toggleSave(post.id, username);
    setSavedState(nowSaved);
  };

  const handleUnlock = () => {
    if (!post.price) return;
    const ok = spendCoins(username, post.price, `Kilit açıldı: @${post.author.username}`);
    if (!ok) { setShowJetonSheet(true); return; }
    unlockContent(post.id, username);
    setUnlocked(true);
  };

  const handleSheetSuccess = () => {
    if (!post.price) return;
    const ok = spendCoins(username, post.price, `Kilit açıldı: @${post.author.username}`);
    if (ok) { unlockContent(post.id, username); setUnlocked(true); }
    setShowJetonSheet(false);
  };

  const avatarEl = (
    <div style={{width:38,height:38,borderRadius:'50%',overflow:'hidden',flexShrink:0,
      border:'2px solid rgba(233,30,140,0.5)'}}>
      {post.author.avatarUrl
        ? <img src={post.author.avatarUrl} alt="avatar" style={{width:'100%',height:'100%',objectFit:'cover'}} />
        : <div style={{width:'100%',height:'100%',background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
            display:'flex',alignItems:'center',justifyContent:'center',fontSize:'0.9rem',fontWeight:900,color:'#fff'}}>
            {post.author.displayName[0]}
          </div>
      }
    </div>
  );

  return (
    <div style={{borderBottom:'1px solid rgba(255,255,255,0.06)'}}>

      {/* Header */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 14px'}}>
        {avatarEl}
        <div style={{flex:1}}>
          <div style={{display:'flex',alignItems:'center',gap:5}}>
            <span style={{color:'#fff',fontWeight:800,fontSize:'0.88rem'}}>{post.author.displayName}</span>
            {post.author.verified && (
              <span style={{width:14,height:14,background:'#e91e8c',borderRadius:'50%',
                display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:'0.58rem',color:'#fff'}}>✓</span>
            )}
            {post.type === 'video' && (
              <span style={{background:'rgba(233,30,140,0.2)',borderRadius:6,padding:'1px 6px',
                fontSize:'0.6rem',fontWeight:700,color:'#e91e8c'}}>🎬 Video</span>
            )}
            {post.locked && !unlocked && post.price && (
              <span style={{background:tierColor(post.price),borderRadius:6,padding:'1px 6px',
                fontSize:'0.6rem',fontWeight:800,color:'#fff'}}>{post.price}🪙</span>
            )}
          </div>
          <div style={{display:'flex',alignItems:'center',gap:6,marginTop:1}}>
            <span style={{color:'rgba(255,255,255,0.35)',fontSize:'0.7rem'}}>@{post.author.username}</span>
            {post.author.city && <>
              <span style={{color:'rgba(255,255,255,0.18)',fontSize:'0.65rem'}}>·</span>
              <span style={{color:'rgba(255,255,255,0.28)',fontSize:'0.68rem'}}>📍 {post.author.city}</span>
            </>}
            <span style={{color:'rgba(255,255,255,0.18)',fontSize:'0.65rem'}}>·</span>
            <span style={{color:'rgba(255,255,255,0.28)',fontSize:'0.7rem'}}>{timeAgo(post.ts)}</span>
          </div>
        </div>
        <button onClick={()=>setShowMenu(v=>!v)}
          style={{background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,0.3)',padding:4,position:'relative'}}>
          <MoreHorizontal size={18} />
          {showMenu && (
            <div style={{position:'absolute',right:0,top:28,background:'#1a0030',border:'1px solid rgba(255,255,255,0.1)',
              borderRadius:10,padding:'4px',zIndex:10,minWidth:140}}>
              {['Şikayet Et','Gizle','Paylaş'].map(opt=>(
                <button key={opt} onClick={()=>setShowMenu(false)} style={{
                  display:'block',width:'100%',textAlign:'left',padding:'9px 14px',
                  background:'none',border:'none',color:'rgba(255,255,255,0.7)',fontSize:'0.82rem',cursor:'pointer',borderRadius:7,
                }}>{opt}</button>
              ))}
            </div>
          )}
        </button>
      </div>

      {/* Media */}
      {post.mediaUrl && (
        <div style={{position:'relative',width:'100%',lineHeight:0}}
          onDoubleClick={handleDoubleTap}
          onClick={post.type==='video'&&unlocked?()=>setPlaying(v=>!v):undefined}>

          <img src={post.mediaUrl} alt="post"
            style={{width:'100%',display:'block',minHeight:260,objectFit:'cover',
              filter:(!unlocked&&post.locked)?'blur(28px) brightness(0.45)':'none',
              transition:'filter 0.5s'}}
            loading="lazy" />

          {/* Video overlay */}
          {post.type==='video' && unlocked && (
            <>
              {!playing && (
                <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',
                  background:'rgba(0,0,0,0.25)'}}>
                  <div style={{width:54,height:54,borderRadius:'50%',background:'rgba(0,0,0,0.6)',backdropFilter:'blur(4px)',
                    display:'flex',alignItems:'center',justifyContent:'center'}}>
                    <Play size={24} color="#fff" fill="#fff" style={{marginLeft:3}} />
                  </div>
                </div>
              )}
              {playing && (
                <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',
                  background:'rgba(0,0,0,0.1)'}}>
                  <div style={{width:48,height:48,borderRadius:'50%',background:'rgba(0,0,0,0.45)',
                    display:'flex',alignItems:'center',justifyContent:'center',opacity:0.7}}>
                    <Pause size={20} color="#fff" fill="#fff" />
                  </div>
                </div>
              )}
              {/* Progress bar */}
              <div style={{position:'absolute',bottom:0,left:0,right:0,height:3,background:'rgba(255,255,255,0.2)'}}>
                <div style={{height:'100%',background:'linear-gradient(90deg,#e91e8c,#9b27af)',
                  width:`${progress}%`,transition:'width 0.12s linear'}} />
              </div>
              {post.videoDuration && (
                <div style={{position:'absolute',bottom:8,right:8,background:'rgba(0,0,0,0.7)',
                  borderRadius:6,padding:'2px 7px',color:'#fff',fontSize:'0.7rem',fontWeight:700}}>
                  {post.videoDuration}s
                </div>
              )}
            </>
          )}

          {/* Locked overlay */}
          {post.locked && !unlocked && (
            <div style={{position:'absolute',inset:0,display:'flex',flexDirection:'column',
              alignItems:'center',justifyContent:'center',gap:14,background:'rgba(8,0,16,0.5)'}}>
              <div style={{width:56,height:56,borderRadius:'50%',
                background:`linear-gradient(135deg,${tierColor(post.price!)},#7c3aed)`,
                display:'flex',alignItems:'center',justifyContent:'center',
                boxShadow:`0 0 30px ${tierColor(post.price!)}66`}}>
                <Lock size={22} color="#fff" />
              </div>
              <div style={{textAlign:'center'}}>
                <div style={{color:'#fff',fontWeight:900,fontSize:'0.95rem'}}>Kilitli İçerik</div>
                <div style={{color:'rgba(255,255,255,0.5)',fontSize:'0.75rem',marginTop:2}}>
                  {tierLabel(post.price!)} · {post.price} Jeton
                </div>
              </div>
              <motion.button whileTap={{scale:0.95}} onClick={handleUnlock}
                style={{background:`linear-gradient(135deg,${tierColor(post.price!)},#e91e8c)`,
                  border:'none',borderRadius:12,padding:'12px 28px',color:'#fff',fontWeight:900,
                  fontSize:'0.9rem',cursor:'pointer',boxShadow:`0 8px 28px ${tierColor(post.price!)}55`,
                  display:'flex',alignItems:'center',gap:8}}>
                🪙 {post.price} Jeton ile Aç
              </motion.button>
            </div>
          )}

          {/* Double-tap heart */}
          <AnimatePresence>
            {doubleTap && (
              <motion.div initial={{scale:0,opacity:1}} animate={{scale:1.4,opacity:1}} exit={{scale:1.8,opacity:0}}
                transition={{duration:0.45}}
                style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',pointerEvents:'none'}}>
                <Heart size={72} fill="#e91e8c" color="#e91e8c" style={{filter:'drop-shadow(0 0 22px rgba(233,30,140,0.9))'}} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Story text post (no media) */}
      {post.type==='story' && !post.mediaUrl && (
        <div style={{
          margin:'0 14px',borderRadius:14,padding:'24px 18px',
          background:'linear-gradient(135deg,rgba(233,30,140,0.15),rgba(124,58,237,0.15))',
          border:'1px solid rgba(233,30,140,0.2)',minHeight:100,
          display:'flex',alignItems:'center',justifyContent:'center',
        }}>
          <p style={{color:'rgba(255,255,255,0.8)',fontSize:'0.9rem',lineHeight:1.5,textAlign:'center',margin:0}}>
            💫 {post.caption}
          </p>
        </div>
      )}

      {/* Actions */}
      <div style={{padding:'10px 14px 4px'}}>
        <div style={{display:'flex',alignItems:'center',gap:16}}>
          <motion.button whileTap={{scale:0.72}} onClick={handleLike}
            style={{background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:5,padding:0}}>
            <Heart size={22} fill={liked?'#e91e8c':'none'} color={liked?'#e91e8c':'rgba(255,255,255,0.7)'} />
            <span style={{color:liked?'#e91e8c':'rgba(255,255,255,0.5)',fontSize:'0.82rem',fontWeight:700}}>
              {fmtNum(likeCount)}
            </span>
          </motion.button>

          <button onClick={()=>onCommentOpen(post)}
            style={{background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:5,padding:0}}>
            <MessageCircle size={21} color="rgba(255,255,255,0.7)" />
            <span style={{color:'rgba(255,255,255,0.5)',fontSize:'0.82rem',fontWeight:700}}>
              {fmtNum(commentCount)}
            </span>
          </button>

          <div style={{flex:1}} />
          <button style={{background:'none',border:'none',cursor:'pointer',padding:0,color:'rgba(255,255,255,0.5)'}}>
            <Send size={20} />
          </button>
          <motion.button whileTap={{scale:0.72}} onClick={handleSave}
            style={{background:'none',border:'none',cursor:'pointer',padding:0}}>
            <Bookmark size={21} fill={saved?'#f59e0b':'none'} color={saved?'#f59e0b':'rgba(255,255,255,0.55)'} />
          </motion.button>
        </div>

        {/* Caption */}
        {post.caption && post.type !== 'story' && (
          <p style={{margin:'8px 0 4px',color:'rgba(255,255,255,0.78)',fontSize:'0.83rem',lineHeight:1.5}}>
            <span style={{fontWeight:800,color:'#fff',marginRight:6}}>{post.author.displayName}</span>
            {unlocked || !post.locked ? post.caption : '🔒 Bu içeriği görmek için kilidi aç'}
          </p>
        )}
        {post.type !== 'story' && (
          <div style={{marginBottom:10}}>
            <button onClick={()=>onCommentOpen(post)}
              style={{background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,0.3)',fontSize:'0.72rem',padding:0}}>
              {commentCount > 0 ? `${commentCount} yorumun tümünü gör` : 'Yorum ekle...'}
            </button>
          </div>
        )}
      </div>

      {/* Insufficient jeton bottom sheet */}
      {showJetonSheet && post.price && (
        <InsufficientJetonSheet
          needed={post.price}
          current={getBalance(username)}
          username={username}
          creatorName={post.author.username}
          onSuccess={handleSheetSuccess}
          onClose={() => setShowJetonSheet(false)}
        />
      )}
    </div>
  );
}

/* ─── Main FeedPage ────────────────────────────────────────────────── */
export function FeedPage({ onSelectCreator }: { onSelectCreator?: (id: string) => void }) {
  const { currentUser } = useAuth();
  const username = currentUser?.username ?? '';
  const displayName = currentUser?.displayName || currentUser?.handle || username;
  const avatarUrl = (() => { try { return localStorage.getItem('privora_avatar') || ''; } catch { return ''; } })();

  const [searchQuery, setSearchQuery] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [commentPost, setCommentPost] = useState<FeedPost | null>(null);
  const [feed, setFeed] = useState<FeedPost[]>(() => getMergedFeed(username));
  const [balance, setBalance] = useState(() => getBalance(username));

  // Refresh balance on mount and after unlocks
  useEffect(() => { setBalance(getBalance(username)); }, [username]);

  const handleNewPost = (post: FeedPost) => {
    setFeed(prev => [post, ...prev]);
  };

  const filteredFeed = searchQuery.trim()
    ? feed.filter(p =>
        p.author.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.author.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.caption.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : feed;

  const storyPosts = feed.filter(p => p.type === 'story' && !p.isBot);

  return (
    <div style={{minHeight:'100vh',background:'#080010',paddingBottom:80}}>

      {/* ── Sticky top ── */}
      <div style={{position:'sticky',top:0,zIndex:40,
        background:'rgba(8,0,16,0.94)',backdropFilter:'blur(14px)',
        borderBottom:'1px solid rgba(255,255,255,0.05)'}}>

        {/* Logo + balance row */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px 0'}}>
          <div style={{fontWeight:900,fontSize:'1.3rem',
            background:'linear-gradient(135deg,#e91e8c,#9b27af)',WebkitBackgroundClip:'text',
            WebkitTextFillColor:'transparent'}}>
            Privora
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8,background:'rgba(233,30,140,0.12)',
            borderRadius:20,padding:'5px 12px',border:'1px solid rgba(233,30,140,0.25)'}}>
            <span style={{fontSize:'0.8rem'}}>🪙</span>
            <span style={{color:'#e91e8c',fontWeight:800,fontSize:'0.85rem'}}>{balance}</span>
            <span style={{color:'rgba(255,255,255,0.3)',fontSize:'0.72rem'}}>jeton</span>
          </div>
        </div>

        {/* Search */}
        <div style={{padding:'8px 16px'}}>
          <div style={{display:'flex',alignItems:'center',gap:10,
            background:'rgba(255,255,255,0.07)',borderRadius:12,padding:'9px 13px',
            border:'1px solid rgba(255,255,255,0.09)'}}>
            <Search size={15} color="rgba(255,255,255,0.35)" />
            <input type="text" placeholder="Kullanıcı veya içerik ara..."
              value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}
              style={{background:'none',border:'none',outline:'none',color:'#fff',fontSize:'0.87rem',flex:1}} />
            {searchQuery && (
              <button onClick={()=>setSearchQuery('')}
                style={{background:'none',border:'none',cursor:'pointer',color:'rgba(255,255,255,0.35)',padding:0}}>
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Create post bar */}
        <div style={{display:'flex',gap:8,padding:'0 16px 10px'}}>
          <button onClick={()=>setShowCreate(true)}
            style={{flex:1,display:'flex',alignItems:'center',gap:9,
              background:'rgba(255,255,255,0.06)',border:'1px solid rgba(255,255,255,0.09)',
              borderRadius:24,padding:'9px 14px',cursor:'pointer',color:'rgba(255,255,255,0.35)',fontSize:'0.85rem'}}>
            <div style={{width:26,height:26,borderRadius:'50%',background:'linear-gradient(135deg,#e91e8c,#7c3aed)',
              display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
              <Plus size={13} color="#fff" />
            </div>
            Paylaş...
          </button>
          <button onClick={()=>setShowCreate(true)}
            style={{width:38,height:38,borderRadius:'50%',background:'rgba(255,255,255,0.07)',
              border:'1px solid rgba(255,255,255,0.09)',display:'flex',alignItems:'center',
              justifyContent:'center',cursor:'pointer',flexShrink:0}}>
            <Camera size={16} color="rgba(255,255,255,0.5)" />
          </button>
          <button onClick={()=>setShowCreate(true)}
            style={{width:38,height:38,borderRadius:'50%',background:'rgba(255,255,255,0.07)',
              border:'1px solid rgba(255,255,255,0.09)',display:'flex',alignItems:'center',
              justifyContent:'center',cursor:'pointer',flexShrink:0}}>
            <Video size={16} color="rgba(255,255,255,0.5)" />
          </button>
        </div>
      </div>

      {/* ── Stories ── */}
      <StoryBar
        currentDisplayName={displayName}
        currentAvatarUrl={avatarUrl}
        userStories={storyPosts}
      />

      {/* ── Feed ── */}
      {filteredFeed.length === 0 ? (
        <div style={{textAlign:'center',padding:'60px 20px',color:'rgba(255,255,255,0.3)'}}>
          <div style={{fontSize:'2rem',marginBottom:12}}>🔍</div>
          <div style={{fontWeight:700}}>Sonuç bulunamadı</div>
        </div>
      ) : (
        filteredFeed.map((post, i) => (
          <motion.div key={post.id}
            initial={{opacity:0,y:16}} animate={{opacity:1,y:0}}
            transition={{delay:Math.min(i,8)*0.04,duration:0.3}}>
            <PostCard
              post={post}
              username={username}
              displayName={displayName}
              onCommentOpen={setCommentPost}
            />
          </motion.div>
        ))
      )}

      {/* ── Modals ── */}
      <AnimatePresence>
        {showCreate && (
          <CreatePostModal
            username={username}
            displayName={displayName}
            avatarUrl={avatarUrl}
            onClose={()=>setShowCreate(false)}
            onPost={handleNewPost}
          />
        )}
        {commentPost && (
          <CommentsSheet
            post={commentPost}
            username={username}
            displayName={displayName}
            onClose={()=>setCommentPost(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
