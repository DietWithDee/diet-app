import React, { useState, useEffect, useRef, useCallback } from 'react';
import SEO from '../../Components/SEO';
import WomanImg from '../../assets/Woman.webp';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Sparkles,
  Stethoscope,
  X
} from 'lucide-react';
import { useWebHaptics } from 'web-haptics/react';
import WhatsAppPopup from '../../Components/WhatsAppPopup';
import SocialRedirectPopup from '../../Components/SocialRedirectPopup';
import { getAllEvents } from '../../firebaseEventsUtils';

const INDIVIDUAL_SERVICES = [
  {
    title: '1-on-1 Clinical Consultations',
    desc: 'Private virtual sessions with Registered Dietitian Nana Ama Dwamena tailored to your health history and Ghanaian meals.',
    cta: 'Book a Session',
    to: '/contactUs',
    icon: Stethoscope,
    iconBg: 'bg-[#FFF1E6] text-[#D9651E]',
    border: 'border-[#F7D7BE]/80 hover:border-[#F6841F]'
  },
  {
    title: 'StartRight 2027 Cohort',
    badge: 'Jan 2027',
    desc: 'Our 8-week group accountability cohort with weekly check-ins, live calls, and dedicated Weight Loss & Weight Gain groups.',
    cta: 'Explore StartRight',
    to: '/startright',
    icon: Sparkles,
    iconBg: 'bg-[#FCECEF] text-[#A83A57]',
    border: 'border-[#F3CBD5]/80 hover:border-[#A83A57]'
  },
  {
    title: 'Tailored Meal Plans',
    desc: 'Self-guided, dietitian-crafted meal guides for weight loss, healthy weight gain, blood sugar balance, and blood pressure.',
    cta: 'Browse Plans',
    to: '/plans',
    icon: FileText,
    iconBg: 'bg-[#EAF5EE] text-[#194B35]',
    border: 'border-[#CBE6D5]/80 hover:border-[#194B35]'
  },
  {
    title: 'OnTrack Diabetes Care',
    desc: 'Specialized Type 2 diabetes & A1c nutrition therapy synced with the OnTrack app—without giving up local dishes.',
    cta: 'View OnTrack',
    to: '/ontrack',
    icon: Activity,
    iconBg: 'bg-[#FDF5E4] text-[#9A6314]',
    border: 'border-[#F1DEC0]/80 hover:border-[#9A6314]'
  }
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
  }
};

function ServicesContactSection() {
  const navigate = useNavigate();
  const { trigger } = useWebHaptics();
  const waUrl =
    'https://wa.me/233592330870?text=Hello%2C%20I%E2%80%99d%20like%20to%20inquire%20about%20DietWithDee%20services%20or%20partnerships';

  const [showWhatsAppPopup, setShowWhatsAppPopup] = useState(false);

  // Unified events state
  const [allEvents, setAllEvents] = useState([]);
  const [isEventsLoading, setIsEventsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past'

  // Lightbox state
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState('right');
  const [touchStartX, setTouchStartX] = useState(0);
  const [touchEndX, setTouchEndX] = useState(0);
  const lightboxRef = useRef(null);
  const eventsScrollerRef = useRef(null);
  const [isEventsPaused, setIsEventsPaused] = useState(false);
  const minSwipeDistance = 50;

  // Event redirect modal state
  const [eventRedirect, setEventRedirect] = useState({
    isOpen: false,
    url: '',
    title: '',
    isPast: false
  });

  // Parse YYYY-MM-DD cleanly in local timezone
  const parseEventDate = (dateStr) => {
    if (!dateStr) return new Date(0);
    const parts = dateStr.split('-').map(Number);
    if (parts.length < 3) return new Date(dateStr);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  };

  // Fetch all events from Firebase
  useEffect(() => {
    let mounted = true;
    const fetchEvents = async () => {
      setIsEventsLoading(true);
      const res = await getAllEvents();
      if (mounted && res.success) {
        const events = res.data || [];
        setAllEvents(events);

        const todayDate = new Date();
        todayDate.setHours(0, 0, 0, 0);
        const hasUpcoming = events.some((e) => parseEventDate(e.date) >= todayDate);
        if (!hasUpcoming) {
          setActiveTab('past');
        }
      }
      if (mounted) setIsEventsLoading(false);
    };
    fetchEvents();
    return () => {
      mounted = false;
    };
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcomingEvents = allEvents.filter((e) => parseEventDate(e.date) >= today);
  const pastEvents = allEvents.filter((e) => parseEventDate(e.date) < today);
  const displayedEvents = activeTab === 'upcoming' ? upcomingEvents : pastEvents;

  const combinedEventsSequence = [...upcomingEvents, ...pastEvents];
  const lightboxImages = combinedEventsSequence
    .filter((e) => e.imageUrl)
    .map((e) => ({
      src: e.imageUrl,
      alt: e.title,
      date: e.date,
      location: e.location,
      isUpcoming: parseEventDate(e.date) >= today
    }));

  const openLightbox = useCallback(
    (imageUrl) => {
      const idx = lightboxImages.findIndex((img) => img.src === imageUrl);
      setCurrentImageIndex(idx >= 0 ? idx : 0);
      setIsLightboxOpen(true);
    },
    [lightboxImages]
  );

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
  }, []);

  const goToNextImage = useCallback(() => {
    setSlideDirection('right');
    setCurrentImageIndex((prev) => (prev === lightboxImages.length - 1 ? 0 : prev + 1));
  }, [lightboxImages.length]);

  const goToPreviousImage = useCallback(() => {
    setSlideDirection('left');
    setCurrentImageIndex((prev) => (prev === 0 ? lightboxImages.length - 1 : prev - 1));
  }, [lightboxImages.length]);

  const handleTouchStart = (e) => {
    setTouchEndX(0);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    const distance = touchStartX - touchEndX;
    if (distance > minSwipeDistance) goToNextImage();
    if (distance < -minSwipeDistance) goToPreviousImage();
  };

  // Preload adjacent lightbox images
  useEffect(() => {
    if (isLightboxOpen && lightboxImages.length > 1) {
      const nextIdx = (currentImageIndex + 1) % lightboxImages.length;
      const prevIdx = (currentImageIndex - 1 + lightboxImages.length) % lightboxImages.length;
      [nextIdx, prevIdx].forEach((idx) => {
        if (lightboxImages[idx]?.src) {
          const img = new Image();
          img.src = lightboxImages[idx].src;
        }
      });
    }
  }, [isLightboxOpen, currentImageIndex, lightboxImages]);

  // Keyboard support for lightbox
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowRight') goToNextImage();
      if (event.key === 'ArrowLeft') goToPreviousImage();
    };
    if (isLightboxOpen) {
      document.addEventListener('keydown', handleKeyDown);
      if (lightboxRef.current) lightboxRef.current.focus();
    }
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isLightboxOpen, closeLightbox, goToNextImage, goToPreviousImage]);

  const scrollToSection = (id) => {
    trigger('nudge');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollEventsBy = useCallback((direction) => {
    const scroller = eventsScrollerRef.current;
    if (!scroller) return;
    const firstCard = scroller.querySelector('article');
    const step = firstCard ? firstCard.offsetWidth + 16 : 340;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;

    if (direction > 0) {
      if (scroller.scrollLeft >= maxScroll - 16) {
        scroller.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        scroller.scrollTo({ left: Math.min(maxScroll, scroller.scrollLeft + step), behavior: 'smooth' });
      }
    } else if (scroller.scrollLeft <= 16) {
      scroller.scrollTo({ left: maxScroll, behavior: 'smooth' });
    } else {
      scroller.scrollTo({ left: Math.max(0, scroller.scrollLeft - step), behavior: 'smooth' });
    }
  }, []);

  // Reset horizontal scroll position when switching Upcoming / Past tab
  useEffect(() => {
    if (eventsScrollerRef.current) {
      eventsScrollerRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, [activeTab]);

  // Gentle auto-scroll sideways (pauses while hovering, touching, or when lightbox is open)
  useEffect(() => {
    if (isEventsPaused || isLightboxOpen || displayedEvents.length <= 1) return undefined;
    const timer = setInterval(() => {
      scrollEventsBy(1);
    }, 3400);
    return () => clearInterval(timer);
  }, [isEventsPaused, isLightboxOpen, displayedEvents.length, scrollEventsBy]);

  return (
    <>
      <SEO
        title="Services & Events | DietWithDee Nutrition & Wellness Programs"
        description="Explore DietWithDee's nutrition consultations, StartRight 2027 cohort, tailored meal plans, corporate wellness talks, and community events by Nana Ama Dwamena, RD."
        keywords="DietWithDee Services, Nutrition Programs, Wellness Events, Corporate Wellness Ghana, Meal Plans, Nana Ama Dwamena"
        image="https://dietwithdee.org/LOGO.webp"
        url="https://dietwithdee.org/services"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          serviceType: 'Clinical Nutrition & Corporate Wellness',
          provider: {
            '@type': 'MedicalBusiness',
            name: 'DietWithDee',
            url: 'https://dietwithdee.org'
          },
          areaServed: ['Ghana', 'Worldwide'],
          hasOfferCatalog: {
            '@type': 'OfferCatalog',
            name: 'DietWithDee Care & Wellness Services',
            itemListElement: [
              { '@type': 'Offer', itemOffered: { '@type': 'Service', name: '1-on-1 Clinical Nutrition Consultations', url: 'https://dietwithdee.org/contactUs' } },
              { '@type': 'Offer', itemOffered: { '@type': 'Course', name: 'StartRight 2027 Cohort', url: 'https://dietwithdee.org/startright' } },
              { '@type': 'Offer', itemOffered: { '@type': 'Product', name: 'Tailored Ghanaian Meal Plans', url: 'https://dietwithdee.org/plans' } },
              { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'OnTrack Diabetes Nutrition Care', url: 'https://dietwithdee.org/ontrack' } },
              { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Corporate Wellness, Speaking & Brand Collaborations', url: 'https://dietwithdee.org/contactUs?tier=custom' } }
            ]
          }
        }}
      />

      <div className="min-h-screen bg-[#FAF6F4] text-[#13261E] font-montserrat pt-[82px] sm:pt-28 pb-24 selection:bg-[#F6841F] selection:text-white overflow-x-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
          {/* ============================================================== */}
          {/* 1. MODERN HERO WITH CREATIVE WOMAN-IN-GREEN STUDIO FRAME       */}
          {/* ============================================================== */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-2">
            {/* Left Copy */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              className="lg:col-span-7 space-y-5"
            >
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF5EE] text-[#194B35] text-[11px] font-extrabold uppercase tracking-[0.16em]">
                <Sparkles size={12} className="text-[#F6841F]" />
                <span>Services &amp; Community Events</span>
              </span>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-serif-cormorant font-bold text-[#13261E] leading-[1.08] tracking-tight">
                Transform Your Health with Our Specialized{' '}
                <span className="text-[#194B35]">Services</span>
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-[#57504C] font-medium leading-relaxed max-w-xl">
                Whether you&apos;re booking a private 1-on-1 consultation, joining our StartRight
                cohort, or inviting Nana Ama Dwamena to speak to your organization—we make
                evidence-based Ghanaian nutrition practical and lasting.
              </p>

              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    trigger('nudge');
                    navigate('/contactUs');
                  }}
                  className="px-7 py-3.5 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white font-extrabold text-sm shadow-[0_12px_28px_rgba(246,132,31,0.3)] hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2 cursor-pointer border-none"
                >
                  <span>Book a Consultation</span>
                  <ArrowRight size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('events-gallery')}
                  className="px-6 py-3.5 rounded-full bg-white hover:bg-stone-50 border border-stone-200/90 text-[#13261E] font-bold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Calendar size={15} className="text-[#194B35]" />
                  <span>Explore Events</span>
                </button>
              </div>
            </motion.div>

            {/* Right: Creative Grounded Studio Arch Frame for Woman.webp */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 flex justify-center"
            >
              <div className="relative w-full max-w-sm">
                {/* Soft Arch / Window Card that grounds her flush to the bottom */}
                <div className="relative rounded-t-[180px] rounded-b-[36px] bg-gradient-to-b from-[#EAF5EE] via-[#F2F8F4] to-[#FFF1E6]/80 border border-white shadow-[0_24px_60px_-24px_rgba(19,38,30,0.16)] pt-8 px-5 overflow-hidden">
                  {/* Subtle warm halo behind her */}
                  <div
                    className="absolute top-12 left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[#F6841F]/12 blur-2xl pointer-events-none"
                    aria-hidden="true"
                  />

                  <img
                    src={WomanImg}
                    alt="Happy DietWithDee client checking her personalized nutrition plan on her phone"
                    className="relative z-10 w-full max-w-[300px] mx-auto block mix-blend-multiply translate-y-2"
                  />
                </div>

                {/* Floating Micro-Card 1 (Top Left) */}
                <div className="absolute -left-2 sm:-left-5 top-12 z-20 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/95 backdrop-blur-md border border-stone-200/80 shadow-md">
                  <span className="w-6 h-6 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center shrink-0">
                    <CheckCircle2 size={14} />
                  </span>
                  <span className="text-[11px] font-extrabold text-[#13261E] whitespace-nowrap">
                    Meal plan synced
                  </span>
                </div>

                {/* Floating Micro-Card 2 (Bottom Right) */}
                <div className="absolute -right-2 sm:-right-4 bottom-6 z-20 flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#143A28] text-white shadow-lg">
                  <span className="w-6 h-6 rounded-full bg-[#F6841F] text-white flex items-center justify-center shrink-0">
                    <Calendar size={13} />
                  </span>
                  <span className="text-[11px] font-extrabold whitespace-nowrap">
                    1-on-1 &amp; Cohort Care
                  </span>
                </div>
              </div>
            </motion.div>
          </section>

          {/* ============================================================== */}
          {/* 2. ACTIONABLE SERVICES GRID (INDIVIDUALS + B2B / BRANDS)       */}
          {/* ============================================================== */}
          <section id="what-we-offer" className="scroll-mt-24 space-y-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFF1E6] text-[#D45A1A] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                What We Offer
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#13261E]">
                Choose the care that fits your goals.
              </h2>
            </div>

            {/* 4 Balanced Clickable Individual Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {INDIVIDUAL_SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <button
                    key={service.title}
                    type="button"
                    onClick={() => {
                      trigger('nudge');
                      navigate(service.to);
                    }}
                    className={`text-left bg-white rounded-[28px] border ${service.border} p-5 sm:p-6 shadow-[0_10px_28px_-18px_rgba(19,38,30,0.12)] hover:-translate-y-0.5 transition-all cursor-pointer group flex flex-col justify-between gap-4`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-12 h-12 rounded-full ${service.iconBg} flex items-center justify-center`}
                        >
                          <Icon size={21} />
                        </div>
                        {service.badge && (
                          <span className="px-2.5 py-1 rounded-full bg-[#FCECEF] text-[#A83A57] text-[10px] font-extrabold uppercase tracking-wider">
                            {service.badge}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#13261E]">
                          {service.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                          {service.desc}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#194B35] group-hover:text-[#F6841F] transition-colors">
                      <span>{service.cta}</span>
                      <ArrowRight
                        size={14}
                        className="group-hover:translate-x-0.5 transition-transform"
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Dedicated Dark-Forest B2B / Corporate & Brand Collaborations Card */}
            <div className="bg-[#143A28] text-white rounded-[32px] p-6 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
              <div
                className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-[#F6841F]/18 blur-3xl pointer-events-none"
                aria-hidden="true"
              />

              <div className="relative z-10 space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 text-[#F7D78C] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                  <Building2 size={12} />
                  <span>For Brands &amp; Organizations</span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  Corporate Wellness, Speaking &amp; Brand Collaborations
                </h3>

                <p className="text-xs sm:text-sm text-emerald-100/90 font-medium leading-relaxed">
                  Bring Registered Dietitian Nana Ama Dwamena to your workplace, conference, or
                  wellness campaign with engaging, culturally relevant nutrition sessions.
                </p>

                <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-emerald-100">
                  {['Workplace Nutrition Talks', 'Brand Campaigns', 'Team Health Screenings'].map(
                    (item) => (
                      <span
                        key={item}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10"
                      >
                        <Check size={12} className="text-[#F7D78C]" strokeWidth={3} />
                        <span>{item}</span>
                      </span>
                    )
                  )}
                </div>
              </div>

              <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    trigger('nudge');
                    navigate('/contactUs?tier=custom');
                  }}
                  className="px-6 py-3.5 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer border-none transition-colors shadow-md"
                >
                  <span>Request Proposal</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowWhatsAppPopup(true)}
                  className="px-6 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer border border-white/15 transition-colors"
                >
                  <MessageCircle size={14} />
                  <span>Chat on WhatsApp</span>
                </button>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 3. MODERNIZED EVENTS SHOWCASE (SNAP-SCROLL MOBILE + GRID)      */}
          {/* ============================================================== */}
          <section id="events-gallery" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EAF5EE] text-[#194B35] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                  Community &amp; Outreaches
                </span>
                <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#13261E]">
                  Our Events
                </h2>
                <p className="text-xs sm:text-sm text-[#57504C] font-medium">
                  Upcoming wellness programs and highlights from past workshops.
                </p>
              </div>

              {/* Clean Pill Toggle */}
              <div className="bg-white p-1 rounded-full border border-stone-200/85 inline-flex items-center gap-1 self-start sm:self-auto shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('upcoming')}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer border-none ${
                    activeTab === 'upcoming'
                      ? 'bg-[#143A28] text-white shadow-xs'
                      : 'bg-transparent text-[#57504C] hover:text-[#13261E]'
                  }`}
                >
                  Upcoming ({upcomingEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('past')}
                  className={`px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer border-none ${
                    activeTab === 'past'
                      ? 'bg-[#143A28] text-white shadow-xs'
                      : 'bg-transparent text-[#57504C] hover:text-[#13261E]'
                  }`}
                >
                  Past ({pastEvents.length})
                </button>
              </div>
            </div>

            {isEventsLoading ? (
              <div className="flex justify-center py-14">
                <div className="w-8 h-8 border-4 border-[#194B35] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : displayedEvents.length === 0 ? (
              <div className="text-center p-8 sm:p-10 bg-white rounded-[30px] border border-stone-200/80 max-w-lg mx-auto space-y-3 shadow-2xs">
                <div className="w-14 h-14 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center mx-auto">
                  <Calendar size={26} />
                </div>
                <h3 className="text-lg font-extrabold text-[#13261E]">
                  {activeTab === 'upcoming' ? 'Next event brewing...' : 'No past events yet'}
                </h3>
                <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed max-w-xs mx-auto">
                  {activeTab === 'upcoming'
                    ? "We're planning our next community wellness experience. Check back soon or explore StartRight 2027."
                    : 'Browse back later for photos and recaps from our wellness workshops.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div
                  ref={eventsScrollerRef}
                  onMouseEnter={() => setIsEventsPaused(true)}
                  onMouseLeave={() => setIsEventsPaused(false)}
                  onTouchStart={() => setIsEventsPaused(true)}
                  onTouchEnd={() => setIsEventsPaused(false)}
                  className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-3 -mx-4 px-4 sm:mx-0 sm:px-0"
                >
                  {displayedEvents.map((event) => (
                    <article
                      key={event.id}
                      className="w-[82vw] sm:w-[340px] lg:w-[360px] shrink-0 snap-start bg-white rounded-[28px] border border-stone-200/85 overflow-hidden shadow-[0_10px_28px_-18px_rgba(19,38,30,0.14)] flex flex-col"
                    >
                    {/* Crisp Image Top (Tap to Expand Lightbox) */}
                    <div
                      onClick={() => event.imageUrl && openLightbox(event.imageUrl)}
                      className={`relative aspect-[4/3] bg-[#EDE7E2] overflow-hidden group ${
                        event.imageUrl ? 'cursor-pointer' : ''
                      }`}
                    >
                      {event.imageUrl ? (
                        <>
                          <img
                            src={event.imageUrl}
                            alt={event.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <span
                            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
                            aria-hidden="true"
                          >
                            <Maximize2 size={13} />
                          </span>
                        </>
                      ) : (
                        <div className="w-full h-full bg-[#143A28] flex items-center justify-center text-white/35">
                          <Calendar size={40} />
                        </div>
                      )}

                      {event.date && (
                        <span
                          className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 shadow-sm ${
                            activeTab === 'upcoming'
                              ? 'bg-[#194B35] text-white'
                              : 'bg-white/92 text-[#13261E] backdrop-blur-md'
                          }`}
                        >
                          <Calendar size={11} />
                          <span>{event.date}</span>
                        </span>
                      )}
                    </div>

                    {/* Clean Details Footer */}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3.5">
                      <div className="space-y-1.5">
                        <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#13261E] leading-snug">
                          {event.title}
                        </h3>
                        {event.location && (
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6E6560]">
                            <MapPin size={13} className="text-[#194B35] shrink-0" />
                            <span className="truncate">{event.location}</span>
                          </div>
                        )}
                      </div>

                      {event.eventLink && (
                        <button
                          type="button"
                          onClick={() =>
                            setEventRedirect({
                              isOpen: true,
                              url: event.eventLink,
                              title: event.title,
                              isPast: activeTab === 'past'
                            })
                          }
                          className={`w-full py-2.5 px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer border-none transition-colors ${
                            activeTab === 'upcoming'
                              ? 'bg-[#F6841F] hover:bg-[#e17211] text-white'
                              : 'bg-[#EAF5EE] hover:bg-[#dceee3] text-[#194B35]'
                          }`}
                        >
                          <span>{activeTab === 'upcoming' ? 'Join Event' : 'Watch Recording'}</span>
                          <ExternalLink size={12} />
                        </button>
                      )}
                    </div>
                  </article>
                ))}
                </div>

                {displayedEvents.length > 1 && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-[#6E6560]">
                      Swipe or tap arrows · Tap any photo to expand
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          trigger('light');
                          scrollEventsBy(-1);
                        }}
                        aria-label="Scroll events left"
                        className="w-9 h-9 rounded-full bg-white border border-stone-200/90 hover:border-[#194B35] text-[#13261E] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          trigger('light');
                          scrollEventsBy(1);
                        }}
                        aria-label="Scroll events right"
                        className="w-9 h-9 rounded-full bg-white border border-stone-200/90 hover:border-[#194B35] text-[#13261E] flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* ============================================================== */}
          {/* 4. QUIET DIRECT CONTACT STRIP                                  */}
          {/* ============================================================== */}
          <section className="bg-white rounded-[28px] border border-stone-200/80 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-extrabold text-[#13261E]">
                Have a question about services or bookings?
              </h2>
              <p className="text-xs sm:text-sm text-[#57504C] font-medium">
                Reach out directly—we respond quickly on WhatsApp and email.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-extrabold">
              <button
                type="button"
                onClick={() => setShowWhatsAppPopup(true)}
                className="px-4 py-2.5 rounded-full bg-[#143A28] hover:bg-[#0f2d1f] text-white inline-flex items-center gap-1.5 cursor-pointer border-none transition-colors"
              >
                <MessageCircle size={14} />
                <span>WhatsApp</span>
              </button>
              <a
                href="tel:+233592330870"
                className="inline-flex items-center gap-1.5 text-[#57504C] hover:text-[#13261E] transition-colors"
              >
                <Phone size={13} className="text-[#194B35]" />
                <span>059 233 0870</span>
              </a>
              <a
                href="mailto:dietwdee@gmail.com"
                className="inline-flex items-center gap-1.5 text-[#57504C] hover:text-[#13261E] transition-colors"
              >
                <Mail size={13} className="text-[#194B35]" />
                <span>dietwdee@gmail.com</span>
              </a>
            </div>
          </section>
        </div>

        {/* Lightbox Modal */}
        {isLightboxOpen && lightboxImages.length > 0 && (
          <div
            className="fixed inset-0 bg-black/90 backdrop-blur-md flex items-center justify-center z-[100] p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Image gallery lightbox"
            ref={lightboxRef}
            tabIndex={-1}
          >
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-50 cursor-pointer border-none"
              aria-label="Close image gallery"
            >
              <X size={20} />
            </button>

            <div className="absolute top-5 left-5 text-white/90 text-xs font-bold bg-white/10 px-3.5 py-1.5 rounded-full backdrop-blur-sm z-50 flex items-center gap-2">
              <span>
                {currentImageIndex + 1} / {lightboxImages.length}
              </span>
              <span className="opacity-40">•</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  lightboxImages[currentImageIndex]?.isUpcoming
                    ? 'bg-[#194B35] text-white'
                    : 'bg-white/15 text-white'
                }`}
              >
                {lightboxImages[currentImageIndex]?.isUpcoming ? 'Upcoming' : 'Past Event'}
              </span>
            </div>

            <div
              className="relative max-w-5xl max-h-[85vh] flex flex-col items-center justify-center w-full h-full"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <img
                key={currentImageIndex}
                src={lightboxImages[currentImageIndex]?.src}
                alt={lightboxImages[currentImageIndex]?.alt || 'Event image'}
                decoding="async"
                fetchPriority="high"
                className={`max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl transition-all duration-300 ${
                  slideDirection === 'right' ? 'slide-in-right' : 'slide-in-left'
                }`}
              />

              {lightboxImages[currentImageIndex]?.alt && (
                <p className="mt-4 text-white/90 text-sm font-semibold text-center bg-black/40 px-4 py-1.5 rounded-full max-w-lg truncate">
                  {lightboxImages[currentImageIndex].alt}
                </p>
              )}

              {lightboxImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goToPreviousImage}
                    className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center text-2xl backdrop-blur-sm transition-all cursor-pointer border-none"
                    aria-label="Previous image"
                  >
                    &lsaquo;
                  </button>
                  <button
                    type="button"
                    onClick={goToNextImage}
                    className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/12 hover:bg-white/25 text-white flex items-center justify-center text-2xl backdrop-blur-sm transition-all cursor-pointer border-none"
                    aria-label="Next image"
                  >
                    &rsaquo;
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {/* Single Unified Event Redirect Modal */}
        <SocialRedirectPopup
          isOpen={eventRedirect.isOpen}
          onClose={() => setEventRedirect({ isOpen: false, url: '', title: '', isPast: false })}
          onConfirm={() => {
            if (eventRedirect.url) {
              window.open(eventRedirect.url, '_blank', 'noopener,noreferrer');
            }
            setEventRedirect({ isOpen: false, url: '', title: '', isPast: false });
          }}
          platformName={eventRedirect.isPast ? 'Event Recording' : 'Online Event'}
          icon={<ExternalLink size={22} />}
          colorClass={eventRedirect.isPast ? 'from-[#F6841F] to-[#e17211]' : 'from-[#194B35] to-[#143A28]'}
          message={
            eventRedirect.isPast && eventRedirect.title
              ? `This event "${eventRedirect.title}" was held online. Would you like to watch the recording now?`
              : 'You are about to leave this site to join our online event. Would you like to proceed?'
          }
        />

        {/* WhatsApp Confirmation Popup */}
        <WhatsAppPopup
          isOpen={showWhatsAppPopup}
          onClose={() => setShowWhatsAppPopup(false)}
          onConfirm={() => {
            window.open(waUrl, '_blank', 'noopener,noreferrer');
            setShowWhatsAppPopup(false);
          }}
        />
      </div>
    </>
  );
}

export default ServicesContactSection;
