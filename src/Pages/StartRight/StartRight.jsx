import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Flame,
  HeartHandshake,
  Loader2,
  Lock,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Utensils
} from 'lucide-react';
import { useWebHaptics } from 'web-haptics/react';
import SEO from '../../Components/SEO';
import StartRightHero from '../../Components/StartRightHero';
import TestimonialsCarousel from '../../Components/TestimonialsCarousel';
import { db, functions, safeLogEvent } from '../../firebaseConfig';
import { useAuth } from '../../AuthContext';
import { useToast } from '../../Contexts/ToastContext';
import { isValidEmail } from '../../utils/validation';
import { useClientCount } from '../../utils/clientStats';

import startRightJoyImg from '../../assets/startright/StartRight2.jpg';
import startRightTrustImg from '../../assets/startright/StartRight3.jpg';

const DEFAULT_COHORT_CONFIG = {
  isOpen: true,
  cohortName: 'StartRight 2027 Cohort',
  startDateLabel: 'January 2027',
  priceGhs: 1200,
  compareAtPriceGhs: 1500,
  durationWeeks: 8,
  spotsTotal: 30
};

const GOAL_TRACKS = [
  {
    value: 'Weight Loss',
    badge: 'Track 01 · Fat Loss',
    title: 'Weight Loss Cohort',
    summary:
      'Sustainable fat loss built around real Ghanaian meals, portion confidence, and weekly accountability—no starvation or crash diets.',
    groupHint: 'Unlocks the Weight Loss WhatsApp Group',
    icon: TrendingDown,
    cardBg: 'bg-[#EEF7F1]',
    cardBorder: 'border-[#C9E5D3]',
    iconBg: 'bg-white text-[#194B35]',
    pillBg: 'bg-[#194B35] text-white'
  },
  {
    value: 'Weight Gain',
    badge: 'Track 02 · Healthy Gain',
    title: 'Weight Gain Cohort',
    summary:
      'Structured, healthy weight & lean mass gain with calorie-smart Ghanaian meal strategies, appetite coaching, and steady weekly wins.',
    groupHint: 'Unlocks the Weight Gain WhatsApp Group',
    icon: TrendingUp,
    cardBg: 'bg-[#FDF0F3]',
    cardBorder: 'border-[#F3CBD5]',
    iconBg: 'bg-white text-[#B84462]',
    pillBg: 'bg-[#B84462] text-white'
  }
];

const PROGRAM_PILLARS = [
  {
    icon: Calendar,
    iconWrap: 'bg-[#EAF5EE] text-[#194B35]',
    ring: 'border-[#D4EBD9]',
    title: '8-Week Guided Roadmap',
    desc: 'A crystal-clear 8-week structure that replaces guesswork with realistic routines you can actually keep all year.'
  },
  {
    icon: ClipboardCheck,
    iconWrap: 'bg-[#FCECEF] text-[#B84462]',
    ring: 'border-[#F5D2DC]',
    title: 'Weekly Progress Check-Ins',
    desc: 'Every single week we review your meals, track real wins, and fine-tune your plan before old habits sneak back.'
  },
  {
    icon: PhoneCall,
    iconWrap: 'bg-[#FFF1E6] text-[#D9651E]',
    ring: 'border-[#F9D8BF]',
    title: 'Live Weekly Coaching Calls',
    desc: 'Direct interactive group calls with Registered Dietitian Nana Ama Dwamena to tackle cravings, plateaus, and real-life schedules.'
  },
  {
    icon: MessageCircle,
    iconWrap: 'bg-[#FDF5E4] text-[#9A6314]',
    ring: 'border-[#F2DFBA]',
    title: 'Dedicated WhatsApp Cohort',
    desc: 'Instant invite to your goal-specific group (Weight Loss or Weight Gain) right after payment—accountability that keeps you moving.'
  }
];

const TRUST_REASONS = [
  {
    icon: Utensils,
    badgeBg: 'bg-[#FFF1E6] text-[#D9651E]',
    title: 'Built for Ghanaian meals & busy schedules',
    desc: 'Waakye, jollof, banku, office lunches, family dinners—you learn how to eat well in your real life, not live off bland salads.'
  },
  {
    icon: ShieldCheck,
    badgeBg: 'bg-[#EAF5EE] text-[#194B35]',
    title: 'Led directly by a Registered Dietitian',
    desc: 'Evidence-based clinical guidance from Nana Ama Dwamena, RD—zero detox teas, zero dangerous gimmicks, zero copy-paste PDFs.'
  },
  {
    icon: HeartHandshake,
    badgeBg: 'bg-[#FCECEF] text-[#B84462]',
    title: 'Personal warmth + serious accountability',
    desc: 'We celebrate your progress, troubleshoot tough weeks fast, and make sure New Year energy turns into permanent 2027 habits.'
  }
];

const JOURNEY_STEPS = [
  {
    weeks: 'Weeks 1–2',
    label: 'Reset & Baseline',
    detail: 'Set your goal targets, kitchen basics, and realistic meal rhythm.'
  },
  {
    weeks: 'Weeks 3–4',
    label: 'Real-Life Routine',
    detail: 'Navigate workdays, cravings, and social meals with weekly check-ins.'
  },
  {
    weeks: 'Weeks 5–6',
    label: 'Momentum & Fine-Tuning',
    detail: 'Adjust portions, break plateaus, and lock in noticeable changes.'
  },
  {
    weeks: 'Weeks 7–8',
    label: '2027 Independence',
    detail: 'Graduate with sustainable habits that stay long after Week 8.'
  }
];

const FAQS = [
  {
    q: 'What happens immediately after I complete payment?',
    a: 'Your Paystack payment is verified automatically in seconds right here on this page, unlocking a direct button to join your dedicated Weight Loss or Weight Gain StartRight WhatsApp cohort—plus a confirmation email with your receipt and link.'
  },
  {
    q: 'Will I have to stop eating Ghanaian food?',
    a: 'Never. Dee designs realistic nutrition guidance around familiar Ghanaian meals and everyday schedules so you actually enjoy what you eat while hitting your target.'
  },
  {
    q: 'Can I pay with Mobile Money (MoMo)?',
    a: 'Yes! Checkout is powered securely by Paystack and accepts MTN MoMo, Telecel Cash, AT Money, and Visa or Mastercard.'
  },
  {
    q: 'What if I miss one of the live weekly calls?',
    a: 'You will not fall behind—key takeaways, weekly check-ins, and ongoing support continue right inside your private StartRight WhatsApp group.'
  }
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
  }
};

function StartRight() {
  const location = useLocation();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { trigger } = useWebHaptics();
  const clientCount = useClientCount();

  const [cohortConfig, setCohortConfig] = useState(DEFAULT_COHORT_CONFIG);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    goal: '',
    message: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isPaying, setIsPaying] = useState(false);
  const [isRegisteringInterest, setIsRegisteringInterest] = useState(false);
  const [interestSaved, setInterestSaved] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  // Post-payment verification state (?reference=... returned by Paystack)
  const [verifyStatus, setVerifyStatus] = useState('idle'); // 'idle' | 'verifying' | 'confirmed' | 'error'
  const [verifyError, setVerifyError] = useState('');
  const [enrollment, setEnrollment] = useState(null);
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState('');
  const verifiedRef = useRef(false);
  const goalSectionRef = useRef(null);
  const contactSectionRef = useRef(null);

  // Prefill from signed-in Google account if available
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user.displayName || '',
        email: prev.email || user.email || ''
      }));
    }
  }, [user]);

  // Reset checkout spinner when returning via browser Back button (bfcache)
  useEffect(() => {
    const resetPayState = () => setIsPaying(false);
    window.addEventListener('pageshow', resetPayState);
    return () => window.removeEventListener('pageshow', resetPayState);
  }, []);

  // Load public cohort config (price/start date/open status; WhatsApp invite stays private on server)
  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      if (!db) return;
      try {
        const snap = await getDoc(doc(db, 'settings', 'startright'));
        if (active && snap.exists()) {
          setCohortConfig((prev) => ({ ...prev, ...snap.data() }));
        }
      } catch (err) {
        console.warn('Could not load StartRight settings:', err);
      }
    };
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const verifyPaymentReference = useCallback(async (reference) => {
    if (!reference || !functions) return;
    setVerifyStatus('verifying');
    setVerifyError('');

    try {
      const completeFn = httpsCallable(functions, 'completeStartRightEnrollment');
      const res = await completeFn({ reference });
      if (res.data?.success) {
        setEnrollment(res.data.enrollment || { reference, amount: 1200 });
        setWhatsappGroupUrl(res.data.whatsappGroupUrl || '');
        setVerifyStatus('confirmed');
        trigger('success');
        safeLogEvent('purchase', {
          transaction_id: reference,
          value: res.data.enrollment?.amount || 1200,
          currency: 'GHS',
          items: [{ item_id: 'startright_2027', item_name: 'StartRight 2027 Cohort' }]
        });
      } else {
        setVerifyStatus('error');
        setVerifyError(res.data?.message || 'We could not verify this payment yet.');
      }
    } catch (err) {
      console.error('StartRight payment verification error:', err);
      setVerifyStatus('error');
      setVerifyError(err.message || 'Verification failed. Please retry or contact us on WhatsApp.');
    }
  }, [trigger]);

  // Trigger server-side verification when Paystack redirects back with ?reference=...
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const ref = params.get('reference') || params.get('trxref');
    if (ref && !verifiedRef.current) {
      verifiedRef.current = true;
      verifyPaymentReference(ref);
    }
  }, [location.search, verifyPaymentReference]);

  const scrollToSection = (id) => {
    trigger('nudge');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectTrackAndScroll = (goalValue) => {
    trigger('nudge');
    setFormData((prev) => ({ ...prev, goal: goalValue }));
    if (fieldErrors.goal) {
      setFieldErrors((prev) => ({ ...prev, goal: '' }));
    }
    const el = document.getElementById('enroll');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Please enter your full name.';
    if (!formData.email.trim() || !isValidEmail(formData.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    const digits = formData.phone.replace(/\D/g, '');
    if (digits.length < 9) errors.phone = 'Enter a valid WhatsApp or phone number.';
    if (!formData.goal) errors.goal = 'Please select Weight Loss or Weight Gain.';
    setFieldErrors(errors);
    if (errors.goal) {
      goalSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (errors.name || errors.email || errors.phone) {
      contactSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(errors).length === 0;
  };

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleRegisterAndPay = async (e) => {
    e.preventDefault();
    if (!validateForm() || isPaying) return;
    if (!functions) {
      showToast('Payment service is temporarily unavailable.', 'error');
      return;
    }

    trigger('nudge');
    setIsPaying(true);

    try {
      safeLogEvent('begin_checkout', {
        value: cohortConfig.priceGhs || 1200,
        currency: 'GHS',
        items: [{ item_id: 'startright_2027', item_name: cohortConfig.cohortName }]
      });

      const initPaystack = httpsCallable(functions, 'initializePaystackTransaction');
      const result = await initPaystack({
        tier: 'startright',
        formData: {
          name: formData.name.trim(),
          email: formData.email.trim().toLowerCase(),
          phone: formData.phone.trim(),
          goal: formData.goal,
          message: formData.message.trim()
        },
        callbackOrigin: window.location.origin
      });

      if (result.data?.success && result.data?.authorizationUrl) {
        window.location.assign(result.data.authorizationUrl);
        return;
      }

      throw new Error('Could not start Paystack checkout.');
    } catch (err) {
      console.error('StartRight checkout init failed:', err);
      showToast(err.message || 'Unable to start Paystack checkout right now.', 'error');
      setIsPaying(false);
    }
  };

  const handleRegisterInterestOnly = async () => {
    if (!validateForm() || isRegisteringInterest) return;
    if (!functions) {
      showToast('Service is temporarily unavailable.', 'error');
      return;
    }

    trigger('nudge');
    setIsRegisteringInterest(true);
    try {
      const registerFn = httpsCallable(functions, 'registerStartRightInterest');
      const res = await registerFn({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        goal: formData.goal,
        notes: formData.message.trim()
      });

      if (res.data?.success) {
        setInterestSaved(true);
        trigger('success');
        safeLogEvent('generate_lead', { lead_source: 'startright_2027_interest' });
        showToast('Interest registered! You can complete payment anytime below.', 'success');
      }
    } catch (err) {
      console.error('StartRight interest registration error:', err);
      showToast(err.message || 'Could not register interest right now.', 'error');
    } finally {
      setIsRegisteringInterest(false);
    }
  };

  const effectivePrice = Number(cohortConfig.priceGhs) || 1200;
  const rawCompareAt = Number(cohortConfig.compareAtPriceGhs) || 1500;
  const priceFormatted = effectivePrice.toLocaleString();
  const compareAtPriceFormatted = rawCompareAt > effectivePrice ? rawCompareAt.toLocaleString() : '';
  const fallbackWhatsAppUrl = `https://wa.me/233592330870?text=${encodeURIComponent(
    `Hello Dee! I just completed payment for StartRight 2027 (${enrollment?.whatsappGroupLabel || enrollment?.goal || 'Cohort'}, Ref: ${enrollment?.reference || ''}). Please add me to the StartRight WhatsApp group!`
  )}`;
  const groupCtaHref = whatsappGroupUrl || fallbackWhatsAppUrl;

  return (
    <>
      <SEO
        title="StartRight 2027 Cohort | 8-Week Nutrition Accountability Program"
        description="Join StartRight, DietWithDee's 8-week New Year's cohort program for 2027. Early Bird GH₵ 1,200 (regularly GH₵ 1,500) with weekly check-ins, live coaching calls, and dedicated Weight Loss & Weight Gain WhatsApp cohorts."
        keywords="StartRight 2027, DietWithDee Cohort, Ghana Dietitian Program, 8 Week Nutrition Accountability, Weight Loss Ghana, Weight Gain Ghana, Nana Ama Dwamena"
        image="https://dietwithdee.org/startright-og.jpg"
        url="https://dietwithdee.org/startright"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: cohortConfig.cohortName,
            description:
              '8-week Registered Dietitian-led nutrition accountability cohort with weekly check-ins, live coaching calls, tailored Ghanaian health plans, and dedicated Weight Loss & Weight Gain WhatsApp cohorts.',
            provider: {
              '@type': 'Organization',
              name: 'DietWithDee',
              sameAs: 'https://dietwithdee.org'
            },
            offers: {
              '@type': 'Offer',
              price: String(effectivePrice),
              priceCurrency: 'GHS',
              availability: cohortConfig.isOpen
                ? 'https://schema.org/InStock'
                : 'https://schema.org/SoldOut',
              url: 'https://dietwithdee.org/startright'
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((item) => ({
              '@type': 'Question',
              name: item.q,
              acceptedAnswer: {
                '@type': 'Answer',
                text: item.a
              }
            }))
          }
        ]}
      />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-screen bg-[#FAF6F4] text-[#13261E] font-montserrat selection:bg-[#F6841F] selection:text-white overflow-x-hidden"
      >
        {/* ================================================================ */}
        {/* POST-PAYMENT VERIFICATION / WHATSAPP GROUP UNLOCK VIEW           */}
        {/* ================================================================ */}
        {verifyStatus !== 'idle' && (
          <div className="pt-28 pb-24 px-4 sm:px-6 max-w-3xl mx-auto">
            <motion.section
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-[36px] border border-stone-200/80 shadow-[0_24px_70px_-24px_rgba(19,38,30,0.14)] p-7 sm:p-12 text-center space-y-7"
            >
              {verifyStatus === 'verifying' && (
                <div className="py-10 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center mx-auto">
                    <Loader2 size={32} className="animate-spin" />
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#13261E]">
                    Confirming your StartRight spot...
                  </h1>
                  <p className="text-sm sm:text-base text-[#57504C] max-w-md mx-auto leading-relaxed">
                    Verifying your Paystack transaction securely and unlocking your private cohort
                    WhatsApp invite link.
                  </p>
                </div>
              )}

              {verifyStatus === 'error' && (
                <div className="py-6 space-y-5 max-w-lg mx-auto">
                  <div className="w-16 h-16 rounded-full bg-[#FCECEF] text-[#B84462] flex items-center justify-center mx-auto">
                    <ShieldAlert size={30} />
                  </div>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#13261E]">
                    We couldn&apos;t confirm that payment yet
                  </h1>
                  <p className="text-sm sm:text-base text-[#57504C] leading-relaxed">
                    {verifyError}
                  </p>
                  <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const params = new URLSearchParams(location.search);
                        const ref = params.get('reference') || params.get('trxref');
                        if (ref) verifyPaymentReference(ref);
                      }}
                      className="px-7 py-3.5 rounded-full bg-[#13261E] hover:bg-[#1e3a2e] text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer border-none"
                    >
                      <RefreshCw size={15} />
                      <span>Retry Verification</span>
                    </button>
                    <a
                      href={fallbackWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-7 py-3.5 rounded-full bg-[#194B35] hover:bg-[#133b29] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={16} />
                      <span>Message Dee on WhatsApp</span>
                    </a>
                  </div>
                </div>
              )}

              {verifyStatus === 'confirmed' && (
                <div className="space-y-6 max-w-xl mx-auto py-2">
                  <div className="relative w-24 h-24 mx-auto">
                    <img
                      src={startRightTrustImg}
                      alt="Registered Dietitian Nana Ama Dwamena"
                      className="w-24 h-24 rounded-full object-cover object-top ring-4 ring-[#FCECEF] shadow-md"
                    />
                    <span className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#194B35] text-white flex items-center justify-center ring-4 ring-white">
                      <CheckCircle2 size={20} />
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#EAF5EE] text-[#194B35] text-xs font-extrabold uppercase tracking-[0.16em]">
                      <Check size={14} />
                      <span>
                        Payment Confirmed · GH₵ {(enrollment?.amount || 1200).toLocaleString()}
                      </span>
                    </div>
                    <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#13261E] leading-[1.04]">
                      Welcome to{' '}
                      <span className="font-serif-cormorant italic font-semibold text-[#D45A1A]">
                        StartRight
                      </span>
                      {enrollment?.name ? `, ${enrollment.name.split(' ')[0]}` : ''}!
                    </h1>
                    <p className="text-sm sm:text-base text-[#57504C] leading-relaxed">
                      Your 8-week cohort spot is officially locked in (Ref:{' '}
                      <code className="px-2.5 py-0.5 rounded-full bg-[#F3ECE8] text-[#13261E] text-xs font-mono font-semibold">
                        {enrollment?.reference}
                      </code>
                      ). Tap below to enter your private cohort WhatsApp group right away.
                    </p>
                  </div>

                  <div className="pt-2 space-y-3">
                    <a
                      href={groupCtaHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#194B35] hover:bg-[#133b29] text-white font-extrabold text-sm sm:text-base shadow-[0_14px_34px_rgba(25,75,53,0.28)] hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2.5"
                    >
                      <MessageCircle size={19} />
                      <span>
                        Join the StartRight{' '}
                        {enrollment?.whatsappGroupLabel || enrollment?.goal || ''} WhatsApp Group
                      </span>
                      <ArrowRight size={17} />
                    </a>
                    <p className="text-xs text-[#6E6560]">
                      We also emailed your receipt &amp; private invite link to{' '}
                      <strong className="text-[#13261E]">{enrollment?.email}</strong>.
                    </p>
                  </div>

                  <div className="pt-5 border-t border-stone-100 flex flex-wrap justify-center gap-4 text-xs font-bold text-[#57504C]">
                    <Link to="/my-journey" className="hover:text-[#194B35] transition-colors">
                      Open My Journey →
                    </Link>
                    <span className="text-stone-300">·</span>
                    <Link to="/knowYourBody" className="hover:text-[#194B35] transition-colors">
                      Take KnowYourBody Check →
                    </Link>
                  </div>
                </div>
              )}
            </motion.section>
          </div>
        )}

        {/* ================================================================ */}
        {/* MAIN STARTRIGHT 2027 LANDING & REGISTRATION EXPERIENCE           */}
        {/* ================================================================ */}
        {verifyStatus === 'idle' && (
          <>
            <StartRightHero
              cohortName={cohortConfig.cohortName}
              durationWeeks={cohortConfig.durationWeeks}
              startDateLabel={cohortConfig.startDateLabel}
              priceFormatted={priceFormatted}
              compareAtPriceFormatted={compareAtPriceFormatted}
              clientCount={clientCount}
              fadeToColor="#FAF6F4"
              onPrimaryClick={() => scrollToSection('enroll')}
              onSecondaryClick={() => scrollToSection('how-it-works')}
            />

            {/* ============================================================ */}
            {/* MAIN PAGE CONTAINER                                          */}
            {/* ============================================================ */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 space-y-20 sm:space-y-24">
              {/* 3. PROGRAM PILLARS — CLEAR, ROUND, SOFT-COLORED CARDS */}
              <section id="how-it-works" className="scroll-mt-24 space-y-8">
                <div className="max-w-2xl space-y-3">
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EAF5EE] text-[#194B35] text-[11px] font-extrabold uppercase tracking-[0.18em]">
                    What Your Spot Unlocks
                  </span>
                  <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-[#13261E] leading-[1.06]">
                    Built to help you finish—not just start strong in the New Year.
                  </h2>
                  <p className="text-sm sm:text-base text-[#57504C] font-medium leading-relaxed">
                    Everything inside StartRight is structured around clarity, simplicity, and
                    consistent weekly touchpoints with Dee.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  {PROGRAM_PILLARS.map((pillar) => {
                    const Icon = pillar.icon;
                    return (
                      <motion.div
                        key={pillar.title}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true, amount: 0.2 }}
                        variants={fadeUp}
                        className={`bg-white rounded-[30px] border ${pillar.ring} p-6 sm:p-7 shadow-[0_12px_32px_-20px_rgba(19,38,30,0.12)] hover:-translate-y-0.5 transition-transform space-y-4`}
                      >
                        <div
                          className={`w-14 h-14 rounded-full ${pillar.iconWrap} flex items-center justify-center`}
                        >
                          <Icon size={24} />
                        </div>
                        <div className="space-y-2">
                          <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#13261E]">
                            {pillar.title}
                          </h3>
                          <p className="text-sm text-[#57504C] leading-relaxed font-medium">
                            {pillar.desc}
                          </p>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </section>

              {/* 4. TRUST & PROFESSIONALISM SHOWCASE — StartRight3.jpg */}
              <motion.section
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                variants={fadeUp}
                className="bg-white rounded-[36px] border border-stone-200/80 shadow-[0_24px_64px_-28px_rgba(19,38,30,0.13)] p-5 sm:p-8 lg:p-10"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  {/* Direct Eye-Contact Portrait (StartRight3.jpg) */}
                  <div className="lg:col-span-5 relative">
                    <div className="relative rounded-[28px] overflow-hidden bg-[#ECE7E2] aspect-[4/5] shadow-md">
                      <img
                        src={startRightTrustImg}
                        alt="Nana Ama Dwamena, Registered Dietitian smiling warmly across the desk"
                        loading="lazy"
                        className="w-full h-full object-cover object-top"
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(to top, rgba(19,38,30,0.72) 0%, rgba(19,38,30,0.22) 55%, transparent 100%)'
                        }}
                      />
                      <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/92 backdrop-blur-md shadow-sm">
                        <div className="leading-tight">
                          <p className="text-xs sm:text-sm font-extrabold text-[#13261E]">
                            Nana Ama Dwamena, RD
                          </p>
                          <p className="text-[11px] font-semibold text-[#6E6560]">
                            Your Lead Dietitian for all 8 weeks
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-[#EAF5EE] text-[#194B35] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                          
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Clear Persuasive Clinical Trust Messaging */}
                  <div className="lg:col-span-7 space-y-6">
                    <div className="space-y-3">
                      <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FCECEF] text-[#A83A57] text-[11px] font-extrabold uppercase tracking-[0.18em]">
                        Why StartRight Works
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#13261E] leading-[1.06]">
                        Real clinical expertise.{' '}
                        <span className="font-serif-cormorant italic font-semibold text-[#194B35]">
                          Community support.
                        </span>
                      </h2>
                      <p className="text-sm sm:text-base text-[#57504C] font-medium leading-relaxed">
                        You don&apos;t need another strict 7-day detox or generic meal sheet you
                        abandon by week two. You need a qualified professional checking in on
                        you, answering your real questions, and helping you build habits that fit
                        your actual life.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {TRUST_REASONS.map((reason) => {
                        const Icon = reason.icon;
                        return (
                          <div
                            key={reason.title}
                            className="flex items-start gap-4 p-4 rounded-2xl bg-[#FAF6F4] border border-stone-200/60"
                          >
                            <div
                              className={`w-11 h-11 rounded-full ${reason.badgeBg} flex items-center justify-center shrink-0 mt-0.5`}
                            >
                              <Icon size={20} />
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-sm sm:text-base font-extrabold text-[#13261E]">
                                {reason.title}
                              </h3>
                              <p className="text-xs sm:text-sm text-[#57504C] leading-relaxed font-medium">
                                {reason.desc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed px-1">
                      <strong className="font-extrabold text-[#194B35]">Bonus:</strong> Finishers
                      also get an invite to a special end-of-cohort meet-up with Dee to celebrate
                      your 8-week wins together.
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* 5. TWO DEDICATED COHORT TRACKS + HUMAN JOY — StartRight2.jpg */}
              <motion.section
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                variants={fadeUp}
                className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center"
              >
                {/* Left: Choose Your Track Cards + 8-Week Roadmap */}
                <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF1E6] text-[#D45A1A] text-[11px] font-extrabold uppercase tracking-[0.18em]">
                      <Flame size={13} />
                      <span>Two Dedicated WhatsApp Cohorts</span>
                    </span>
                    <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#13261E] leading-[1.06]">
                      One program. Two focused communities built for{' '}
                      <span className="font-serif-cormorant italic font-semibold text-[#D45A1A]">
                        your exact goal.
                      </span>
                    </h2>
                    <p className="text-sm sm:text-base text-[#57504C] font-medium leading-relaxed">
                      Pick your track when you register—your weekly guidance and private WhatsApp
                      group are matched directly to whether you&apos;re focused on losing fat or
                      gaining healthy weight.
                    </p>
                  </div>

                  {/* Interactive Track Selector Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {GOAL_TRACKS.map((track) => {
                      const Icon = track.icon;
                      const isPicked = formData.goal === track.value;
                      return (
                        <button
                          key={track.value}
                          type="button"
                          onClick={() => handleSelectTrackAndScroll(track.value)}
                          className={`text-left rounded-[28px] p-6 border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                            track.cardBg
                          } ${
                            isPicked
                              ? 'border-[#13261E] shadow-md -translate-y-0.5'
                              : `${track.cardBorder} hover:border-[#13261E]/40 hover:-translate-y-0.5`
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-2">
                              <div
                                className={`w-12 h-12 rounded-full ${track.iconBg} flex items-center justify-center shadow-2xs`}
                              >
                                <Icon size={22} />
                              </div>
                              <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#57504C]">
                                {track.badge}
                              </span>
                            </div>

                            <h3 className="text-lg font-black tracking-tight text-[#13261E]">
                              {track.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#4B4440] leading-relaxed font-medium">
                              {track.summary}
                            </p>
                          </div>

                          <span
                            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-extrabold ${track.pillBg}`}
                          >
                            <span>Choose {track.value}</span>
                            <ArrowRight size={14} />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Compact 4-Stage 8-Week Journey */}
                  <div className="bg-white rounded-[28px] border border-stone-200/75 p-5 sm:p-6 space-y-4">
                    <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#194B35]">
                      How Your 8 Weeks Unfold
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {JOURNEY_STEPS.map((step, idx) => (
                        <div key={step.weeks} className="flex items-start gap-3">
                          <span className="w-7 h-7 rounded-full bg-[#FAF6F4] border border-stone-200 text-[#13261E] text-xs font-black flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="text-xs font-extrabold text-[#13261E]">
                              {step.weeks} · <span className="text-[#194B35]">{step.label}</span>
                            </p>
                            <p className="text-xs text-[#6E6560] font-medium leading-relaxed mt-0.5">
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Joyful Watermelon Portrait (StartRight2.jpg) */}
                <div className="lg:col-span-5 order-1 lg:order-2">
                  <div className="relative rounded-[34px] overflow-hidden bg-[#ECE9E3] border-4 border-white shadow-[0_24px_60px_-24px_rgba(19,38,30,0.2)] aspect-[4/5]">
                    <img
                      src={startRightJoyImg}
                      alt="Registered Dietitian Nana Ama Dwamena playfully holding a watermelon slice"
                      loading="lazy"
                      className="w-full h-full object-cover object-top"
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 h-36 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(19,38,30,0.68) 0%, rgba(19,38,30,0.18) 55%, transparent 100%)'
                      }}
                    />
                    <div className="absolute inset-x-4 bottom-4 px-4 py-3.5 rounded-2xl bg-white/94 backdrop-blur-md shadow-sm flex items-center gap-3">
                      <span className="w-10 h-10 rounded-full bg-[#FFF1E6] text-[#F6841F] flex items-center justify-center shrink-0">
                        <Sparkles size={19} />
                      </span>
                      <p className="text-xs sm:text-[13px] font-extrabold text-[#13261E] leading-snug">
                        Healthy eating shouldn&apos;t feel like punishment—let&apos;s make it a
                        lifestyle you actually enjoy.
                      </p>
                    </div>

                    <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed px-1">
                      <strong className="font-extrabold text-[#194B35]">Bonus:</strong> Finishers
                      also get an invite to a special end-of-cohort meet-up with Dee to celebrate
                      your 8-week wins together.
                    </p>
                  </div>
                </div>
              </motion.section>

              {/* 6. ENROLLMENT & PAYMENT CARD */}
              <section
                id="enroll"
                className="scroll-mt-24 bg-white rounded-[36px] border border-stone-200/85 shadow-[0_28px_80px_-30px_rgba(19,38,30,0.18)] overflow-hidden"
              >
                {/* Rich Forest Pricing Banner */}
                <div className="relative bg-[#143A28] text-white p-6 sm:p-10 overflow-hidden">
                  <div
                    className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#F6841F]/18 blur-3xl pointer-events-none"
                    aria-hidden="true"
                  />
                  <div
                    className="absolute -left-20 -bottom-24 w-64 h-64 rounded-full bg-[#F4B6C2]/15 blur-3xl pointer-events-none"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="space-y-2.5 max-w-xl">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#F7D78C]">
                        <Sparkles size={12} className="text-[#F6841F] shrink-0" />
                        <span>
                          {cohortConfig.durationWeeks} Weeks · {cohortConfig.startDateLabel}
                        </span>
                      </p>
                      <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-[1.06]">
                        Lock in your spot in{' '}
                        <span className="font-serif-cormorant italic font-semibold text-[#F7D78C]">
                          StartRight 2027.
                        </span>
                      </h2>
                      <p className="sm:hidden text-xs font-medium text-emerald-100/90 leading-relaxed">
                        Weekly check-ins, live coaching calls &amp; private WhatsApp cohort.
                      </p>
                      <div className="hidden sm:flex flex-wrap gap-2 pt-1 text-xs font-semibold text-emerald-100/95">
                        {[
                          '8-Week Structured Plan',
                          'Weekly Check-Ins',
                          'Live Coaching Calls',
                          'Private Goal WhatsApp Group'
                        ].map((perk) => (
                          <span
                            key={perk}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/10"
                          >
                            <Check size={12} className="text-[#F7D78C]" strokeWidth={3} />
                            <span>{perk}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="lg:text-right shrink-0 bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl px-6 py-4 space-y-1">
                      {compareAtPriceFormatted && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F6841F]/25 border border-[#F6841F]/40 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F7D78C]">
                          Early Bird Discount
                        </div>
                      )}
                      <div className="flex items-baseline lg:justify-end gap-2.5 pt-0.5">
                        {compareAtPriceFormatted && (
                          <span className="text-base sm:text-lg font-bold text-emerald-200/65 line-through">
                            GH₵ {compareAtPriceFormatted}
                          </span>
                        )}
                        <span className="text-3xl sm:text-4xl font-black text-[#F7D78C] leading-none">
                          GH₵ {priceFormatted}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-emerald-100/90">
                        One-time · {compareAtPriceFormatted ? 'Save GH₵ 300 · ' : ''}Instant group unlock
                      </div>
                    </div>
                  </div>
                </div>

                {/* Form Body */}
                <div className="p-6 sm:p-10 space-y-6">
                  {!cohortConfig.isOpen && (
                    <div className="p-4 rounded-2xl bg-[#FDF5E4] border border-[#F1DEC0] text-[#7A4D0D] text-xs sm:text-sm font-semibold">
                      This cohort is currently paused/full—leave your details below to register
                      your interest and get first priority when the next batch opens.
                    </div>
                  )}

                  {interestSaved && (
                    <div className="p-4 rounded-2xl bg-[#EAF5EE] border border-[#C6E4D2] flex items-start gap-3">
                      <CheckCircle2 size={20} className="text-[#194B35] shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <p className="text-sm font-extrabold text-[#13261E]">
                          Your interest is registered!
                        </p>
                        <p className="text-xs sm:text-sm text-[#2C5843] leading-relaxed font-medium">
                          We&apos;ve saved your details for StartRight 2027. Ready to lock in your
                          spot and unlock your WhatsApp cohort right away? Tap{' '}
                          <strong>Register &amp; Pay GH₵ {priceFormatted}</strong> below.
                        </p>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleRegisterAndPay} className="space-y-6">
                    {/* Goal Track Selection First for Clarity */}
                    <div ref={goalSectionRef} className="scroll-mt-24">
                      <label className="block text-xs font-extrabold uppercase tracking-[0.14em] text-[#13261E] mb-2.5">
                        1. Choose Your 2027 Cohort Track *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {GOAL_TRACKS.map((track) => {
                          const Icon = track.icon;
                          const selected = formData.goal === track.value;
                          return (
                            <button
                              key={track.value}
                              type="button"
                              onClick={() => {
                                trigger('nudge');
                                setFormData((prev) => ({ ...prev, goal: track.value }));
                                if (fieldErrors.goal) {
                                  setFieldErrors((prev) => ({ ...prev, goal: '' }));
                                }
                              }}
                              className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-3.5 ${
                                selected
                                  ? 'bg-[#143A28] text-white border-[#143A28] shadow-md'
                                  : fieldErrors.goal
                                  ? 'bg-[#FDF0F3]/60 text-[#13261E] border-rose-300 hover:border-rose-400'
                                  : 'bg-[#FAF6F4] text-[#13261E] border-stone-200/90 hover:border-[#194B35]/50 hover:bg-white'
                              }`}
                            >
                              <div
                                className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                                  selected
                                    ? 'bg-white/15 text-[#F7D78C]'
                                    : `${track.cardBg} text-[#13261E]`
                                }`}
                              >
                                <Icon size={20} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm sm:text-base font-extrabold">
                                    {track.value}
                                  </span>
                                  {selected && (
                                    <span className="w-5 h-5 rounded-full bg-[#F6841F] text-white flex items-center justify-center shrink-0">
                                      <Check size={12} strokeWidth={3} />
                                    </span>
                                  )}
                                </div>
                                <p
                                  className={`text-[11px] sm:text-xs mt-0.5 font-medium ${
                                    selected ? 'text-emerald-100/90' : 'text-[#6E6560]'
                                  }`}
                                >
                                  {track.groupHint}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                      {fieldErrors.goal && (
                        <p className="text-xs font-semibold text-rose-600 mt-1.5">
                          {fieldErrors.goal}
                        </p>
                      )}
                    </div>

                    {/* Contact Details */}
                    <div ref={contactSectionRef} className="scroll-mt-24">
                      <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#13261E] mb-3">
                        2. Your Contact Details
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-[#57504C] mb-1.5">
                            Full Name *
                          </label>
                          <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleFieldChange}
                            placeholder="Ama Mensah"
                            className={`w-full px-4 py-3.5 rounded-2xl bg-[#FAF6F4] focus:bg-white border text-sm font-medium text-[#13261E] focus:outline-none focus:ring-2 focus:ring-[#194B35]/20 focus:border-[#194B35] ${
                              fieldErrors.name ? 'border-rose-400' : 'border-stone-200/90'
                            }`}
                          />
                          {fieldErrors.name && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.name}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#57504C] mb-1.5">
                            Email Address *
                          </label>
                          <input
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleFieldChange}
                            placeholder="you@example.com"
                            className={`w-full px-4 py-3.5 rounded-2xl bg-[#FAF6F4] focus:bg-white border text-sm font-medium text-[#13261E] focus:outline-none focus:ring-2 focus:ring-[#194B35]/20 focus:border-[#194B35] ${
                              fieldErrors.email ? 'border-rose-400' : 'border-stone-200/90'
                            }`}
                          />
                          {fieldErrors.email && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.email}
                            </p>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-[#57504C] mb-1.5">
                            WhatsApp Number *
                          </label>
                          <input
                            type="tel"
                            name="phone"
                            value={formData.phone}
                            onChange={handleFieldChange}
                            placeholder="059 000 0000"
                            className={`w-full px-4 py-3.5 rounded-2xl bg-[#FAF6F4] focus:bg-white border text-sm font-medium text-[#13261E] focus:outline-none focus:ring-2 focus:ring-[#194B35]/20 focus:border-[#194B35] ${
                              fieldErrors.phone ? 'border-rose-400' : 'border-stone-200/90'
                            }`}
                          />
                          {fieldErrors.phone && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#57504C] mb-1.5">
                        Tell Dee what you want to achieve in 2027 (Optional)
                      </label>
                      <textarea
                        name="message"
                        value={formData.message}
                        onChange={handleFieldChange}
                        rows={3}
                        maxLength={500}
                        placeholder="Share your target weight, daily routine, struggles, or what would make these 8 weeks a huge win..."
                        className="w-full px-4 py-3.5 rounded-2xl bg-[#FAF6F4] focus:bg-white border border-stone-200/90 text-sm font-medium text-[#13261E] resize-none focus:outline-none focus:ring-2 focus:ring-[#194B35]/20 focus:border-[#194B35]"
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3.5 pt-1">
                      {cohortConfig.isOpen && (
                        <button
                          type="submit"
                          disabled={isPaying || isRegisteringInterest}
                          className="flex-1 py-4 px-7 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white font-extrabold text-sm sm:text-base tracking-wide transition-all shadow-[0_14px_34px_rgba(246,132,31,0.3)] hover:shadow-[0_18px_40px_rgba(246,132,31,0.38)] hover:-translate-y-0.5 disabled:opacity-60 inline-flex items-center justify-center gap-2.5 cursor-pointer border-none"
                        >
                          {isPaying ? (
                            <>
                              <Loader2 size={18} className="animate-spin" />
                              <span>Redirecting to Paystack...</span>
                            </>
                          ) : (
                            <>
                              <span>Register &amp; Pay GH₵ {priceFormatted}</span>
                              <ArrowRight size={17} />
                            </>
                          )}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleRegisterInterestOnly}
                        disabled={isPaying || isRegisteringInterest}
                        className={`${
                          cohortConfig.isOpen ? 'sm:w-auto' : 'flex-1'
                        } py-4 px-7 rounded-full bg-[#FAF6F4] hover:bg-[#F2EAE6] text-[#13261E] border border-stone-200/90 font-bold text-sm transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer`}
                      >
                        {isRegisteringInterest ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : (
                          <span>Register Interest First</span>
                        )}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100 text-xs font-semibold text-[#6E6560]">
                      <span className="inline-flex items-center gap-1.5">
                        <Lock size={14} className="text-[#194B35]" />
                        <span>Secured by Paystack (MTN MoMo, Telecel, AT &amp; Card)</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#194B35]">
                        <MessageCircle size={14} />
                        <span>
                          {formData.goal
                            ? `${formData.goal} WhatsApp link unlocks right after payment`
                            : 'Dedicated WhatsApp cohort unlocks immediately after payment'}
                        </span>
                      </span>
                    </div>
                  </form>
                </div>
              </section>

              {/* 7. CLIENT SOCIAL PROOF (AFTER PRICE FORM) */}
              <section className="bg-white/80 rounded-[36px] border border-stone-200/75 p-6 sm:p-10 shadow-[0_14px_45px_-24px_rgba(19,38,30,0.1)]">
                <TestimonialsCarousel id="startright-stories" />
              </section>

              {/* 8. QUICK CONFIDENCE FAQ */}
              <section className="max-w-3xl mx-auto space-y-6">
                <div className="text-center space-y-2">
                  <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#FCECEF] text-[#A83A57] text-[11px] font-extrabold uppercase tracking-[0.18em]">
                    Quick Answers
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#13261E]">
                    Questions before you join?
                  </h2>
                </div>

                <div className="space-y-3">
                  {FAQS.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div
                        key={item.q}
                        className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden shadow-2xs"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            trigger('nudge');
                            setOpenFaq(isOpen ? -1 : idx);
                          }}
                          className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer bg-transparent border-none"
                        >
                          <span className="text-sm sm:text-base font-extrabold text-[#13261E]">
                            {item.q}
                          </span>
                          <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
                              isOpen
                                ? 'bg-[#143A28] text-white rotate-180'
                                : 'bg-[#FAF6F4] text-[#57504C]'
                            }`}
                          >
                            <ChevronDown size={16} />
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <p className="px-6 pb-5 text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                                {item.a}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </>
        )}
      </motion.div>
    </>
  );
}

export default StartRight;
