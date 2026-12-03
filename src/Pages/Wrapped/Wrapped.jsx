import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import html2canvas from 'html2canvas-pro';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Download,
  Loader2,
  Pause,
  Play,
  Share2,
  Sparkles,
  Activity,
  Volume2,
  VolumeX
} from 'lucide-react';
import { useWebHaptics } from 'web-haptics/react';
import SEO from '../../Components/SEO';
import Heatwave from '../../Components/Heatwave/Heatwave';
import logo from '../../assets/LOGO.webp';
import { safeLogEvent } from '../../firebaseConfig';
import { useToast } from '../../Contexts/ToastContext';
import { createWrappedSoundEngine } from '../../utils/wrappedAudio';
import { useClientCount } from '../../utils/clientStats';
import {
  WRAPPED_CHAPTER_THEMES,
  getWrappedStatCards,
  RECEIPT_LINE_ITEMS
} from './wrappedChapters';

const SECTION_ORDER = [
  { id: 'intro', label: '2026 Wrapped' },
  { id: 'consultations', label: 'Consultations' },
  { id: 'articlesRead', label: 'Articles Read' },
  { id: 'articlesShared', label: 'Articles Shared' },
  { id: 'plansBought', label: 'Plans Bought' },
  { id: 'receipt', label: 'Receipt & Club' },
  { id: 'outro', label: '2027 Finale' }
];

const revealSpring = {
  hidden: { opacity: 0, y: 48, scale: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: 'spring', stiffness: 230, damping: 20, mass: 0.85 }
  }
};

function Wrapped() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { trigger } = useWebHaptics();
  const clientCount = useClientCount();
  const statCards = useMemo(() => getWrappedStatCards(clientCount), [clientCount]);

  const [activeChapter, setActiveChapter] = useState('intro');
  const [paused, setPaused] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [showScrollPrompt, setShowScrollPrompt] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [soundActive, setSoundActive] = useState(false);
  const [showInAppBanner, setShowInAppBanner] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    return /Instagram|Snapchat|FBAN|FBAV|Musical_ly|BytedanceWebview|TikTok|Line\//i.test(
      navigator.userAgent || ''
    );
  });

  const scrollContainerRef = useRef(null);
  const summaryCardRef = useRef(null);
  const sectionRefs = useRef({});
  const soundEngineRef = useRef(null);
  const soundEnabledRef = useRef(true);
  soundEnabledRef.current = soundEnabled;

  const { scrollYProgress } = useScroll({ container: scrollContainerRef });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 26,
    restDelta: 0.001
  });

  useEffect(() => {
    safeLogEvent('page_view', {
      page_title: 'DietWithDee 2026 Wrapped',
      page_path: '/wrapped'
    });
  }, []);

  // Lightweight ambient Web Audio loop: auto-starts when allowed or on first scroll/tap
  useEffect(() => {
    const engine = createWrappedSoundEngine();
    soundEngineRef.current = engine;

    const unlockAndPlay = async () => {
      const started = await engine.start();
      if (started) {
        setSoundActive(true);
        window.removeEventListener('pointerdown', unlockAndPlay);
        window.removeEventListener('touchstart', unlockAndPlay);
        window.removeEventListener('keydown', unlockAndPlay);
      }
    };

    unlockAndPlay();
    window.addEventListener('pointerdown', unlockAndPlay, { passive: true });
    window.addEventListener('touchstart', unlockAndPlay, { passive: true });
    window.addEventListener('keydown', unlockAndPlay);

    const onVisibility = () => {
      if (document.hidden) {
        engine.pause();
      } else if (soundEnabledRef.current) {
        engine.start().then((ok) => {
          if (ok) setSoundActive(true);
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('pointerdown', unlockAndPlay);
      window.removeEventListener('touchstart', unlockAndPlay);
      window.removeEventListener('keydown', unlockAndPlay);
      document.removeEventListener('visibilitychange', onVisibility);
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  const handleToggleSound = async () => {
    trigger('nudge');
    const nextEnabled = !soundEnabled;
    setSoundEnabled(nextEnabled);
    const engine = soundEngineRef.current;
    if (!engine) return;
    engine.setMuted(!nextEnabled);
    if (nextEnabled) {
      const ok = await engine.start();
      setSoundActive(ok);
    } else {
      setSoundActive(false);
    }
  };

  useEffect(() => {
    const rootEl = scrollContainerRef.current;
    const elements = SECTION_ORDER.map(({ id }) => sectionRefs.current[id]).filter(Boolean);
    if (!rootEl || elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const best = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

        if (best?.target?.dataset?.chapter) {
          setActiveChapter(best.target.dataset.chapter);
        }
      },
      { root: rootEl, threshold: [0.3, 0.55, 0.8] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // Sync chapter filter brightness + subtle snap cue with active Wrapped section
  useEffect(() => {
    soundEngineRef.current?.setChapter(activeChapter);
  }, [activeChapter]);

  // Show a gentle bobbing scroll-down prompt if user stays on a section for 7s (except the final outro)
  useEffect(() => {
    setShowScrollPrompt(false);
    if (activeChapter === 'outro') return undefined;

    const timer = setTimeout(() => {
      setShowScrollPrompt(true);
    }, 7000);

    return () => clearTimeout(timer);
  }, [activeChapter]);

  const currentChapterIndex = SECTION_ORDER.findIndex((item) => item.id === activeChapter);
  const nextChapter =
    currentChapterIndex >= 0 && currentChapterIndex < SECTION_ORDER.length - 1
      ? SECTION_ORDER[currentChapterIndex + 1]
      : null;

  const currentTheme = useMemo(
    () => WRAPPED_CHAPTER_THEMES[activeChapter] || WRAPPED_CHAPTER_THEMES.intro,
    [activeChapter]
  );

  const registerSection = (id) => (node) => {
    if (node) sectionRefs.current[id] = node;
  };

  const scrollToChapter = (id) => {
    trigger('nudge');
    const target = sectionRefs.current[id];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadSummaryCard = async () => {
    if (!summaryCardRef.current || downloadingCard) return;
    trigger('nudge');
    setDownloadingCard(true);

    try {
      safeLogEvent('select_content', {
        content_type: 'wrapped_summary_download',
        item_id: 'wrapped_2026_card'
      });

      const canvas = await html2canvas(summaryCardRef.current, {
        scale: 2,
        backgroundColor: '#080811',
        useCORS: true,
        logging: false
      });

      const dataUrl = canvas.toDataURL('image/png');

      if (showInAppBanner && navigator.share && navigator.canShare) {
        try {
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
          if (blob) {
            const file = new File([blob], 'DietWithDee-2026-Wrapped.png', { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: 'DietWithDee 2026 Wrapped'
              });
              trigger('success');
              return;
            }
          }
        } catch (shareErr) {
          if (shareErr?.name === 'AbortError') return;
        }
      }

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = 'DietWithDee-2026-Wrapped.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      trigger('success');
      showToast(
        showInAppBanner
          ? 'If your in-app browser blocked the download, open this page in Safari/Chrome!'
          : '2026 Wrapped summary card downloaded!',
        'success'
      );
    } catch (err) {
      console.error('Failed to export Wrapped summary card:', err);
      showToast('Could not export card right now. Try taking a screenshot!', 'error');
    } finally {
      setDownloadingCard(false);
    }
  };

  const handleShareWrapped = async () => {
    trigger('success');
    const shareUrl = 'https://dietwithdee.org/wrapped';
    const sharePayload = {
      title: 'My 2026 DietWithDee Wrapped',
      text: 'I got exposed by DietWithDee Wrapped 2026: 0 consultations booked, 0 articles read, 0 plans bought, and 52 Mondays promised 😭 Check yours:',
      url: shareUrl
    };

    safeLogEvent('share', { content_type: 'wrapped_2026', method: 'wrapped_page' });

    if (navigator.share) {
      try {
        await navigator.share(sharePayload);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      showToast('Wrapped link copied! Send it to the group chat.', 'success');
      setTimeout(() => setCopiedShare(false), 2600);
    } catch {
      showToast('Copy failed—share dietwithdee.org/wrapped directly!', 'error');
    }
  };

  return (
    <>
      <SEO
        title="2026 Nutrition Wrapped"
        description="A playful 2026 DietWithDee Wrapped parody for the 95% of us who hovered over Book a Session, read 0 articles, and promised to start every Monday."
        keywords="DietWithDee Wrapped 2026, Nutrition Parody, Ghanaian Dietitian, Nana Ama Dwamena"
        image="https://dietwithdee.org/LOGO.webp"
        url="https://dietwithdee.org/wrapped"
      />

      <div
        ref={scrollContainerRef}
        className="relative h-screen overflow-y-auto overflow-x-hidden snap-y snap-mandatory scroll-smooth bg-[#080811] text-white font-montserrat selection:bg-[#F6841F] selection:text-white"
      >
        {/* Subtle dark aura fallback + Live WebGL2 React Bits Heatwave canvas */}
        <div
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 85%, rgba(74,58,156,0.42), rgba(20,58,40,0.28) 45%, #07070f 82%)'
          }}
          aria-hidden="true"
        >
          <Heatwave
            colors={currentTheme.colors}
            backgroundColor="transparent"
            source={currentTheme.source}
            tilt={currentTheme.tilt}
            spacing={currentTheme.spacing}
            spread={currentTheme.spread}
            heat={currentTheme.heat}
            speed={currentTheme.speed}
            fill={0.32}
            haze={0.28}
            grain={0.22}
            shimmer={0.08}
            intro={true}
            mouseInteraction={true}
            clickWave={true}
            paused={paused}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />
        </div>

        {/* Sticky Minimal 2026 Wrapped Header */}
        <header className="fixed top-0 inset-x-0 z-40">
          <motion.div
            className="h-[3px] bg-gradient-to-r from-[#8eb2ea] via-[#d6f2ef] to-[#F6841F] origin-left"
            style={{ scaleX: smoothProgress }}
          />

          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-3 flex items-center justify-between gap-3">
            <Link
              to="/"
              onClick={() => trigger('nudge')}
              className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 transition-colors"
            >
              <img
                src={logo}
                alt="DietWithDee"
                className="w-6 h-6 rounded-full object-contain bg-white/95 p-0.5"
              />
              <span className="font-transcity text-lg sm:text-xl leading-none pt-1 text-white">
                DietWithDee
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-[#d6f2ef]">
                Wrapped &apos;26
              </span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'Mute background music' : 'Play background music'}
                title={
                  !soundEnabled
                    ? 'Sound off — tap to play'
                    : soundActive
                    ? 'Sound on — tap to mute'
                    : 'Tap anywhere to start background music'
                }
                className={`h-9 px-3 rounded-full backdrop-blur-xl border flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  soundEnabled
                    ? 'bg-black/45 hover:bg-black/65 border-white/15 text-white'
                    : 'bg-black/35 hover:bg-black/55 border-white/10 text-white/60'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 size={14} className={soundActive ? 'text-[#d6f2ef]' : 'text-[#F6841F]'} />
                ) : (
                  <VolumeX size={14} />
                )}
                <span className="hidden sm:inline">
                  {!soundEnabled ? 'Muted' : soundActive ? 'Sound' : 'Tap for sound'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPaused((prev) => !prev)}
                aria-label={paused ? 'Resume background animation' : 'Pause background animation'}
                title={paused ? 'Resume animation' : 'Pause animation'}
                className="w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-xl border border-white/15 flex items-center justify-center text-white/85 hover:text-white transition-colors cursor-pointer"
              >
                {paused ? <Play size={14} /> : <Pause size={14} />}
              </button>

              <button
                type="button"
                onClick={handleShareWrapped}
                className="px-4 py-2 rounded-full bg-white text-stone-950 hover:bg-[#d6f2ef] font-bold text-xs tracking-wide transition-all shadow-lg inline-flex items-center gap-1.5 cursor-pointer border-none"
              >
                {copiedShare ? (
                  <Check size={14} className="text-emerald-700" />
                ) : (
                  <Share2 size={14} />
                )}
                <span>{copiedShare ? 'Copied' : 'Share Wrapped'}</span>
              </button>
            </div>
          </div>

          {showInAppBanner && (
            <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-2">
              <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-2xl bg-black/70 backdrop-blur-xl border border-[#F6841F]/40 text-xs text-white/90 shadow-lg">
                <span>
                  For sound &amp; card download, tap <strong className="text-[#f2d48c]">⋯</strong> and
                  choose <strong className="text-white">Open in Browser</strong>.
                </span>
                <button
                  type="button"
                  onClick={() => setShowInAppBanner(false)}
                  aria-label="Dismiss browser tip"
                  className="text-white/60 hover:text-white font-bold px-1.5 cursor-pointer bg-transparent border-none shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Desktop Chapter Dot Rail */}
        <nav
          aria-label="Wrapped chapters"
          className="hidden lg:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2.5"
        >
          {SECTION_ORDER.map((item) => {
            const isActive = activeChapter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToChapter(item.id)}
                className="group flex items-center gap-2.5 py-1 cursor-pointer bg-transparent border-none focus:outline-none"
              >
                <span
                  className={`text-[10px] font-bold uppercase tracking-[0.16em] transition-all ${
                    isActive
                      ? 'text-white opacity-100'
                      : 'text-white/55 opacity-0 group-hover:opacity-100'
                  }`}
                >
                  {item.label}
                </span>
                <span
                  className={`block rounded-full transition-all duration-300 ${
                    isActive
                      ? 'w-2.5 h-7 bg-[#F6841F] shadow-[0_0_12px_rgba(246,132,31,0.7)]'
                      : 'w-2 h-2 bg-white/35 group-hover:bg-white/80'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* SNAP-SCROLL VERTICAL STORY EXPERIENCE */}
        <main className="relative z-10">
          {/* 1. HERO INTRO */}
          <section
            ref={registerSection('intro')}
            data-chapter="intro"
            className="min-h-screen snap-start snap-always flex flex-col justify-center items-center text-center px-5 sm:px-8 pt-24 pb-16"
          >
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ root: scrollContainerRef, once: false, amount: 0.4 }}
              variants={revealSpring}
              className="max-w-3xl mx-auto space-y-6"
            >
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-[11px] font-bold uppercase tracking-[0.2em] text-[#d6f2ef]">
                <Sparkles size={13} className="text-[#F6841F]" />
                <span>2026 Wrapped</span>
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.03] text-white drop-shadow-sm">
                Your 2026{' '}
                <span className="font-serif-cormorant italic font-semibold text-[#f2d48c]">
                  DietWithDee
                </span>{' '}
                Wrapped.
              </h1>

              <p className="text-base sm:text-xl text-white/85 max-w-xl mx-auto leading-relaxed font-normal">
                Built for our community. You stuck with us through 2026—here&apos;s a look at
                what you did.
              </p>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToChapter('consultations')}
                  className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#F6841F] hover:bg-[#e07312] text-white font-bold text-sm tracking-wide uppercase shadow-[0_10px_35px_rgba(246,132,31,0.35)] hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer border-none"
                >
                  <span>Unwrap Your Stats</span>
                  <ArrowDown size={16} className="animate-bounce" />
                </button>

                <Link
                  to="/blog"
                  onClick={() => trigger('nudge')}
                  className="w-full sm:w-auto px-7 py-4 rounded-full bg-white/12 hover:bg-white/20 backdrop-blur-md border border-white/25 text-white font-semibold text-sm tracking-wide transition-all inline-flex items-center justify-center gap-2"
                >
                  <BookOpen size={15} />
                  <span>Skip &amp; Read Articles</span>
                </Link>
              </div>

              <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/55 pt-6">
                Scroll to snap section by section · Tap backdrop to ripple the heatwave
              </p>
            </motion.div>
          </section>

          {/* 2–5. FOUR SIGNATURE ZERO-STAT PARODY CHAPTERS */}
          {statCards.map((card, idx) => (
            <section
              key={card.id}
              ref={registerSection(card.id)}
              data-chapter={card.id}
              className="min-h-screen snap-start snap-always flex items-center justify-center px-5 sm:px-8 pt-20 pb-12"
            >
              <motion.article
                initial="hidden"
                whileInView="visible"
                viewport={{ root: scrollContainerRef, once: false, amount: 0.4 }}
                variants={revealSpring}
                className="w-full max-w-2xl rounded-3xl bg-black/42 backdrop-blur-xl border border-white/15 p-7 sm:p-11 shadow-2xl space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-bold uppercase tracking-[0.2em]"
                    style={{ color: card.accentColor }}
                  >
                    {card.eyebrow}
                  </span>
                  <span className="text-[11px] font-mono text-white/50">0{idx + 1} / 04</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline gap-4 flex-wrap">
                    <span
                      className="text-7xl sm:text-9xl font-black tracking-tighter leading-none select-none"
                      style={{ color: card.accentColor }}
                    >
                      {card.stat}
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                      {card.headline}
                    </h2>
                  </div>
                </div>

                <p className="text-base sm:text-xl text-white/88 leading-relaxed font-normal">
                  {card.roast}
                </p>

                <div className="inline-block px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-white/80">
                  {card.detailBadge}
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      trigger('nudge');
                      navigate(card.primaryCta.to);
                    }}
                    className="px-6 py-3.5 rounded-full bg-white text-stone-950 hover:bg-[#d6f2ef] font-bold text-xs sm:text-sm tracking-wide uppercase transition-all inline-flex items-center justify-center gap-2 cursor-pointer border-none shadow-lg"
                  >
                    <span>{card.primaryCta.label}</span>
                    <ArrowRight size={15} />
                  </button>

                  {card.secondaryCta && (
                    <button
                      type="button"
                      onClick={() => {
                        trigger('nudge');
                        navigate(card.secondaryCta.to);
                      }}
                      className="px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm tracking-wide transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>{card.secondaryCta.label}</span>
                    </button>
                  )}

                  {card.shareWrapped && (
                    <button
                      type="button"
                      onClick={handleShareWrapped}
                      className="px-6 py-3.5 rounded-full bg-[#F6841F] hover:bg-[#e07312] text-white font-bold text-xs sm:text-sm tracking-wide transition-all inline-flex items-center justify-center gap-2 cursor-pointer border-none"
                    >
                      <Share2 size={15} />
                      <span>Share This Wrapped</span>
                    </button>
                  )}
                </div>
              </motion.article>
            </section>
          ))}

          {/* 6. RECEIPT + SILENT SUPPORTER ARCHETYPE + V2 PREVIEW */}
          <section
            ref={registerSection('receipt')}
            data-chapter="receipt"
            className="min-h-screen snap-start snap-always flex items-center justify-center px-5 sm:px-8 pt-20 pb-12"
          >
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ root: scrollContainerRef, once: false, amount: 0.35 }}
              variants={revealSpring}
              className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch"
            >
              {/* Left: Spotify Wrapped 2026 Parody Receipt */}
              <div className="lg:col-span-6 bg-[#FAF8F5] text-stone-900 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-2xl border border-stone-200 flex flex-col justify-between font-mono">
                <div>
                  <div className="text-center border-b-2 border-dashed border-stone-300 pb-4 space-y-1">
                    <p className="text-[11px] font-bold tracking-[0.22em] text-emerald-800 uppercase">
                      OFFICIAL NUTRITION RECEIPT
                    </p>
                    <h3 className="font-sans text-xl font-black tracking-tight text-stone-900">
                      DIETWITHDEE · YEAR 2026
                    </h3>
                    <p className="text-[11px] text-stone-500">
                      GUEST CHECK #9500 · NO ACCOUNT FOUND
                    </p>
                  </div>

                  <div className="py-5 space-y-3 text-xs sm:text-[13px]">
                    {RECEIPT_LINE_ITEMS.map((line) => (
                      <div key={line.item} className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold text-stone-800">{line.item}</span>
                        <span className="flex-1 border-b border-dotted border-stone-300 mx-1" />
                        <span className="font-bold text-stone-900">{line.qty}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t-2 border-dashed border-stone-300 pt-4 space-y-3 text-center">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>OVERALL CLUB</span>
                    <span className="text-[#1F4E36]">SILENT SUPPORTER CLUB</span>
                  </div>
                  <p className="font-sans text-xs text-stone-600 leading-relaxed">
                    Still zero judgement from Dee. Real food, zero guilt—whenever you’re ready to
                    turn one of those zeros into a one.
                  </p>
                  <div
                    className="h-8 w-full opacity-80"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(90deg, #1c1917 0 2px, transparent 2px 5px, #1c1917 5px 8px, transparent 8px 10px, #1c1917 10px 11px, transparent 11px 15px)'
                    }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              {/* Right: Persona Card + Version 2 Know Your Body Preview */}
              <div className="lg:col-span-6 flex flex-col gap-6">
                <div className="rounded-2xl sm:rounded-3xl bg-black/48 backdrop-blur-xl border border-white/15 p-6 sm:p-7 space-y-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#f2d48c]">
                    Your 2026 Nutrition Persona
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    The Professional Observer
                  </h3>
                  <p className="text-sm text-white/80 leading-relaxed">
                    You know every link on{' '}
                    <span className="text-white font-semibold">dietwithdee.org</span> by heart, nod
                    along to every meal swap video, and genuinely mean well.{' '}
                    <span className="text-[#f2d48c] font-semibold">
                      We are ready whenever you are ready to get started.
                    </span>
                  </p>
                </div>

                <div className="flex-1 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#1F4E36]/80 via-black/55 to-black/65 backdrop-blur-xl border border-emerald-400/30 p-6 sm:p-7 flex flex-col justify-between space-y-5">
                  <div className="space-y-2.5">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-[10px] font-bold uppercase tracking-[0.18em] text-[#d6f2ef]">
                      <Activity size={12} />
                      <span>Coming in 2027</span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-serif-cormorant font-semibold text-white">
                      Want real numbers in 2027 Wrapped?
                    </h3>
                    <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                      Next year’s Wrapped will sync with signed-in accounts and your{' '}
                      <strong className="text-white">Know Your Body</strong> assessments—tracking
                      your saved health checks, session milestones, and favourite guides automatically.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <Link
                      to="/knowYourBody"
                      onClick={() => trigger('nudge')}
                      className="flex-1 px-5 py-3 rounded-full bg-[#F6841F] hover:bg-[#e07312] text-white text-xs font-bold tracking-wide text-center transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Take Know Your Body</span>
                      <ArrowRight size={14} />
                    </Link>
                    <Link
                      to="/my-journey"
                      onClick={() => trigger('nudge')}
                      className="flex-1 px-5 py-3 rounded-full bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold tracking-wide text-center transition-colors"
                    >
                      Open My Journey
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          </section>

          {/* 7. DOWNLOADABLE FINAL SUMMARY CARD + 2027 OUTRO */}
          <section
            ref={registerSection('outro')}
            data-chapter="outro"
            className="min-h-screen snap-start snap-always flex flex-col justify-center items-center px-5 sm:px-8 pt-20 pb-14"
          >
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ root: scrollContainerRef, once: false, amount: 0.35 }}
              variants={revealSpring}
              className="w-full max-w-3xl mx-auto space-y-6"
            >
              {/* Downloadable Poster Card (captured cleanly via html2canvas-pro) */}
              <div
                ref={summaryCardRef}
                className="rounded-3xl border border-white/20 p-6 sm:p-10 shadow-2xl text-center space-y-6"
                style={{
                  background:
                    'radial-gradient(circle at 18% 15%, rgba(74,58,156,0.55), transparent 46%), radial-gradient(circle at 85% 20%, rgba(246,132,31,0.35), transparent 48%), linear-gradient(155deg, #0b1912 0%, #0b0b16 58%, #143A28 100%)'
                }}
              >
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/15">
                  <div className="inline-flex items-center gap-2">
                    <img
                      src={logo}
                      alt="DietWithDee"
                      className="w-6 h-6 rounded-full object-contain bg-white p-0.5"
                    />
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#d6f2ef]">
                      DietWithDee Wrapped · 2026
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#F6841F]/20 text-[#f2d48c] border border-[#F6841F]/40">
                    Community · 2026
                  </span>
                </div>

                {/* 4-Stat Recap Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { value: '700+', label: 'People Helped' },
                    { value: '26', label: 'Articles Published' },
                    { value: '5', label: 'Plans Available' },
                    { value: '3', label: 'Consultation Options' }
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl bg-white/8 border border-white/12 px-3 py-3.5"
                    >
                      <div className="text-3xl sm:text-4xl font-black text-[#f2d48c] leading-none">
                        {item.value}
                      </div>
                      <div className="text-[11px] font-semibold text-white/75 mt-1.5">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>

                <h2 className="text-2xl sm:text-4xl font-serif-cormorant font-normal text-white leading-[1.2] tracking-tight px-1">
                  &ldquo;Thanks for sticking with us throughout this year. We hope to see you for
                  even greater and bigger things in 2027.&rdquo;
                </h2>

                <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70">
                  <span className="font-semibold text-white/90">Nana Ama Dwamena, RD</span>
                  <span className="font-mono">dietwithdee.org/wrapped</span>
                </div>
              </div>

              {/* Action Buttons (outside downloadable poster capture) */}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadSummaryCard}
                  disabled={downloadingCard}
                  className="px-7 py-3.5 rounded-full bg-[#F6841F] hover:bg-[#e07312] text-white font-bold text-xs sm:text-sm tracking-wide uppercase transition-all shadow-lg inline-flex items-center gap-2 cursor-pointer border-none disabled:opacity-60"
                >
                  {downloadingCard ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Preparing PNG...</span>
                    </>
                  ) : (
                    <>
                      <Download size={15} />
                      <span>Download Summary Card</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleShareWrapped}
                  className="px-6 py-3.5 rounded-full bg-white text-stone-950 hover:bg-[#d6f2ef] font-bold text-xs sm:text-sm tracking-wide uppercase transition-all inline-flex items-center gap-2 cursor-pointer border-none"
                >
                  {copiedShare ? (
                    <Check size={15} className="text-emerald-700" />
                  ) : (
                    <Share2 size={15} />
                  )}
                  <span>{copiedShare ? 'Link Copied' : 'Share Wrapped'}</span>
                </button>

                <Link
                  to="/contactUs"
                  onClick={() => trigger('nudge')}
                  className="px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white font-semibold text-xs sm:text-sm tracking-wide transition-all inline-flex items-center gap-2"
                >
                  <Calendar size={15} />
                  <span>Book a Session</span>
                </Link>

                <Link
                  to="/blog"
                  onClick={() => trigger('nudge')}
                  className="px-6 py-3.5 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-white font-semibold text-xs sm:text-sm tracking-wide transition-all inline-flex items-center gap-2"
                >
                  <BookOpen size={15} />
                  <span>Read Articles</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/65 pt-1">
                <Link to="/" className="hover:text-white transition-colors font-semibold">
                  ← Back to DietWithDee Home
                </Link>
                <a
                  href="https://www.instagram.com/diet.withdee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  Instagram (@diet.withdee)
                </a>
                <a
                  href="https://www.tiktok.com/@dietwithdee"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white transition-colors"
                >
                  TikTok (@dietwithdee)
                </a>
              </div>
            </motion.div>
          </section>
        </main>

        {/* 7s Idle Scroll-Down Prompt (single bobbing button pointing down) */}
        <AnimatePresence>
          {showScrollPrompt && nextChapter && (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              transition={{ duration: 0.35 }}
              className="fixed bottom-6 inset-x-0 z-40 flex justify-center pointer-events-none px-4"
            >
              <motion.button
                type="button"
                onClick={() => scrollToChapter(nextChapter.id)}
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                aria-label={`Scroll down to ${nextChapter.label}`}
                className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-black/65 hover:bg-black/80 backdrop-blur-xl border border-white/25 text-white text-xs font-semibold tracking-wide shadow-xl cursor-pointer"
              >
                <span>Scroll down</span>
                <ArrowDown size={14} className="text-[#F6841F]" />
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

export default Wrapped;
