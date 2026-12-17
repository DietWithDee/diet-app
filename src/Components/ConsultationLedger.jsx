import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  User,
  Mail,
  Phone,
  MessageCircle,
  Check,
  CheckCircle2,
  ShieldCheck,
  Clock,
  X,
  ChevronDown,
  ArrowRight,
  Loader2,
  Stethoscope,
  Lock,
  Calendar,
  HeartHandshake,
  Plus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { httpsCallable } from 'firebase/functions';
import { AnimatePresence, motion } from 'framer-motion';
import { useWebHaptics } from 'web-haptics/react';
import { isValidEmail } from '../utils/validation';
import { useToast } from '../Contexts/ToastContext';
import BookingCalendar from './BookingCalendar';
import { functions, safeLogEvent } from '../firebaseConfig';

const CHECKOUT_API_TIMEOUT_MS = 15000;
const REDIRECT_TIMEOUT_MS = 8000;

const withTimeout = (promise, timeoutMs, timeoutMessage) => {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(timeoutMessage);
      err.code = 'checkout/timeout';
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
};

const TIER_VISUALS = {
  initial: {
    icon: Stethoscope,
    iconBg: 'bg-[#FFF1E6] text-[#D9651E]',
    accentRing: 'hover:border-[#F6841F]/60',
    shortTabLabel: 'Initial'
  },
  followup: {
    icon: Calendar,
    iconBg: 'bg-[#EAF5EE] text-[#194B35]',
    accentRing: 'hover:border-[#194B35]/50',
    shortTabLabel: 'Follow-Up'
  },
  custom: {
    icon: HeartHandshake,
    iconBg: 'bg-[#FCECEF] text-[#A83A57]',
    accentRing: 'hover:border-[#A83A57]/45',
    shortTabLabel: 'Custom'
  }
};

/**
 * Shared mobile-first Care Tier picker + Pattern A Slide-Up Checkout Sheet.
 * Used by both /contactUs (standard consultations) and /ontrack (diabetes consultations).
 */
export default function ConsultationLedger({
  tiers,
  bookingSettings = null,
  user = null,
  userProfile = null,
  userResults,
  hasCalculatedResults = false,
  initialTier = null,
  source = 'contact_us',
  isOntrack = false,
  inquiryAnalyticsSource = 'contact_us_tier_03',
  eyebrowText = 'Select a session',
  placeholders = {},
  showPreAssessmentLink = true,
  onOpenWhatsApp,
  onTierRevealed
}) {
  const { showToast } = useToast();
  const { trigger } = useWebHaptics();

  const [activeTier, setActiveTier] = useState(initialTier);
  const [showHealthDetails, setShowHealthDetails] = useState(false);
  const [showOptionalNotes, setShowOptionalNotes] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
    scheduledDate: '',
    scheduledTime: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmittingCheckout, setIsSubmittingCheckout] = useState(false);

  const customTopics = tiers.custom?.topics || [];
  const [inquiryTopic, setInquiryTopic] = useState(customTopics[0] || 'Custom & Specialist Care');
  const [isSubmittingInquiry, setIsSubmittingInquiry] = useState(false);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  const sheetBodyRef = useRef(null);
  const formStartRef = useRef(null);
  const redirectStartedRef = useRef(false);
  const redirectTimerRef = useRef(null);
  const isMountedRef = useRef(true);

  const clearRedirectTimer = useCallback(() => {
    if (redirectTimerRef.current) {
      clearTimeout(redirectTimerRef.current);
      redirectTimerRef.current = null;
    }
  }, []);

  const resetCheckoutState = useCallback(() => {
    clearRedirectTimer();
    redirectStartedRef.current = false;
    if (isMountedRef.current) {
      setIsSubmittingCheckout(false);
    }
  }, [clearRedirectTimer]);

  // Reset spinner when returning via browser Back button (bfcache restore) or leaving page
  useEffect(() => {
    isMountedRef.current = true;

    const handlePageHideOrShow = () => {
      resetCheckoutState();
    };

    const handleVisibilityOrFocus = () => {
      if (redirectStartedRef.current && document.visibilityState === 'visible') {
        resetCheckoutState();
      }
    };

    window.addEventListener('pageshow', handlePageHideOrShow);
    window.addEventListener('pagehide', handlePageHideOrShow);
    window.addEventListener('popstate', handlePageHideOrShow);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isMountedRef.current = false;
      clearRedirectTimer();
      window.removeEventListener('pageshow', handlePageHideOrShow);
      window.removeEventListener('pagehide', handlePageHideOrShow);
      window.removeEventListener('popstate', handlePageHideOrShow);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [resetCheckoutState, clearRedirectTimer]);

  // Lock background scroll & enable Escape key while checkout sheet is open
  useEffect(() => {
    if (!activeTier) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSubmittingCheckout && !isSubmittingInquiry) {
        setActiveTier(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeTier, isSubmittingCheckout, isSubmittingInquiry]);

  // Auto-fill form from signed-in Google account or captured KnowYourBody email when fields are empty
  useEffect(() => {
    let kybEmail = '';
    try {
      kybEmail = localStorage.getItem('knowyourbody_email') || '';
    } catch {
      kybEmail = '';
    }
    const candidateEmail = user?.email || userResults?.email || kybEmail || '';

    if (user || candidateEmail) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user?.displayName || '',
        email: prev.email || candidateEmail,
        phone: prev.phone || userProfile?.phone || ''
      }));
    }
  }, [user, userProfile, userResults?.email]);

  const handleSelectTier = (tierId) => {
    trigger('nudge');
    setFieldErrors({});
    setActiveTier(tierId);
    if (onTierRevealed) onTierRevealed(tierId);

    safeLogEvent('view_item', {
      currency: 'GHS',
      value: tiers[tierId]?.amountGhs || 0,
      items: [{ item_id: tiers[tierId]?.paystackTier || tierId, item_name: tiers[tierId]?.title }]
    });

    if (sheetBodyRef.current) {
      sheetBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleCloseSheet = () => {
    if (isSubmittingCheckout || isSubmittingInquiry) return;
    trigger('light');
    setActiveTier(null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateContactFields = ({ requireMessage = false, requireCalendar = false } = {}) => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Please enter your full name.';
    if (!formData.email.trim()) {
      errors.email = 'Please enter your email address.';
    } else if (!isValidEmail(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!formData.phone.trim()) errors.phone = 'Please enter your WhatsApp or phone number.';
    if (requireMessage && !formData.message.trim()) {
      errors.message = 'Please add a short note about what you need help with.';
    }
    if (requireCalendar && bookingSettings?.enableCalendarBooking) {
      if (!formData.scheduledDate || !formData.scheduledTime) {
        errors.slot = 'Please pick an available consultation date and time slot above.';
      }
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstError = Object.values(errors)[0];
      showToast(firstError, 'error');
      formStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      return false;
    }
    return true;
  };

  const navigateToCheckoutUrl = (url) => {
    clearRedirectTimer();
    redirectStartedRef.current = true;
    redirectTimerRef.current = setTimeout(() => {
      if (isMountedRef.current && redirectStartedRef.current) {
        resetCheckoutState();
        showToast('Checkout took too long to open. Please try again.', 'error');
      }
    }, REDIRECT_TIMEOUT_MS);
    window.location.href = url;
  };

  const handleCheckout = async (tierId) => {
    if (isSubmittingCheckout) return;
    if (!validateContactFields({ requireCalendar: true })) return;

    const tierConfig = tiers[tierId];
    const cleanFormData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      message: formData.message.trim(),
      scheduledDate: formData.scheduledDate || '',
      scheduledTime: formData.scheduledTime || '',
      consultationType: tierId,
      source,
      ...(isOntrack ? { isOntrack: true, amount: tierConfig.amountGhs } : {})
    };

    safeLogEvent('begin_checkout', {
      value: tierConfig.amountGhs,
      currency: 'GHS',
      items: [
        {
          item_id: tierConfig.paystackTier || tierId,
          item_name: tierConfig.analyticsItemName || tierConfig.title,
          item_category: tierConfig.analyticsCategory || 'Clinical Nutrition Consultation',
          price: tierConfig.amountGhs,
          quantity: 1
        }
      ]
    });

    try {
      localStorage.setItem('consultationFormData', JSON.stringify(cleanFormData));
      localStorage.setItem('userResults', JSON.stringify(userResults || {}));
    } catch {
      // Paystack metadata also carries the payload
    }

    clearRedirectTimer();
    redirectStartedRef.current = false;
    setIsSubmittingCheckout(true);
    try {
      const initPaystackFn = httpsCallable(functions, 'initializePaystackTransaction', {
        timeout: CHECKOUT_API_TIMEOUT_MS
      });
      const result = await withTimeout(
        initPaystackFn({
          tier: tierConfig.paystackTier || tierId,
          formData: cleanFormData,
          userResults: userResults || {},
          callbackOrigin: window.location.origin
        }),
        CHECKOUT_API_TIMEOUT_MS,
        'Paystack checkout timed out. Please check your connection and try again.'
      );

      if (!isMountedRef.current) return;

      if (result.data?.success && result.data?.authorizationUrl) {
        navigateToCheckoutUrl(result.data.authorizationUrl);
        return;
      }

      throw new Error('Paystack checkout URL was not returned.');
    } catch (err) {
      if (!isMountedRef.current) return;
      const code = err?.code || '';
      if ((code === 'functions/not-found' || code === 'functions/unimplemented') && tierConfig.fallbackUrl) {
        console.warn('initializePaystackTransaction unavailable, falling back to Paystack Shop link:', err);
        navigateToCheckoutUrl(tierConfig.fallbackUrl);
        return;
      }

      console.error('Checkout initialization failed:', err);
      showToast(
        err?.message || 'Unable to start Paystack checkout right now. Please try again.',
        'error'
      );
      resetCheckoutState();
    }
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingInquiry) return;
    if (!validateContactFields({ requireMessage: true })) return;

    setIsSubmittingInquiry(true);
    try {
      const submitInquiryFn = httpsCallable(functions, 'submitBespokeInquiry', {
        timeout: CHECKOUT_API_TIMEOUT_MS
      });
      const result = await withTimeout(
        submitInquiryFn({
          name: formData.name.trim(),
          email: formData.email.trim(),
          phone: formData.phone.trim(),
          message: formData.message.trim(),
          inquiryTopic
        }),
        CHECKOUT_API_TIMEOUT_MS,
        'Request timed out. Please check your connection or message us on WhatsApp.'
      );

      if (!isMountedRef.current) return;

      if (result.data?.success) {
        safeLogEvent('generate_lead', {
          lead_source: inquiryAnalyticsSource,
          inquiry_topic: inquiryTopic
        });
        setInquirySubmitted(true);
        trigger('success');
        showToast('Care inquiry sent! We will reach out within 24 hours.', 'success');
        return;
      }

      throw new Error('Could not submit inquiry.');
    } catch (err) {
      if (!isMountedRef.current) return;
      const code = err?.code || '';
      if (code === 'functions/not-found' || code === 'functions/unimplemented') {
        const waText = `Hello Nana Ama, my name is ${formData.name.trim()} (${formData.email.trim()}). I'm inquiring about ${inquiryTopic}: ${formData.message.trim()}`;
        window.open(`https://wa.me/233592330870?text=${encodeURIComponent(waText)}`, '_blank', 'noopener,noreferrer');
        showToast('Opened WhatsApp so you can send your inquiry directly.', 'info');
      } else {
        console.error('Bespoke inquiry error:', err);
        showToast(err?.message || 'Could not send inquiry. Please try WhatsApp below.', 'error');
      }
    } finally {
      if (isMountedRef.current) {
        setIsSubmittingInquiry(false);
      }
    }
  };

  const availableTierIds = ['initial', 'followup', 'custom'].filter((id) => Boolean(tiers[id]));
  const selectedTier = activeTier ? tiers[activeTier] : null;
  const isSelectedPaid = activeTier === 'initial' || activeTier === 'followup';

  return (
    <div className="space-y-4">
      {/* Compact Attached Health Profile Pill */}
      {hasCalculatedResults ? (
        <section
          aria-label="Attached Nutrition Profile"
          className="bg-[#EAF5EE] border border-[#CBE6D5] rounded-2xl overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setShowHealthDetails((prev) => !prev)}
            aria-expanded={showHealthDetails}
            className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left bg-transparent cursor-pointer border-none"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 size={15} className="text-[#194B35] shrink-0" />
              <p className="text-xs font-bold text-[#13261E] truncate">
                Assessment attached
                <span className="font-medium text-[#3F6351] ml-1.5">
                  · BMI {userResults.bmi}
                  {userResults.dailyCalories ? ` · ${userResults.dailyCalories} kcal` : ''}
                </span>
              </p>
            </div>
            <ChevronDown
              size={15}
              className={`text-[#194B35] shrink-0 transition-transform duration-200 ${
                showHealthDetails ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showHealthDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="p-3.5 border-t border-[#CBE6D5] grid grid-cols-3 gap-2 text-xs bg-white">
                  <div className="p-2.5 rounded-xl bg-[#FAF6F4]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6560] block">
                      BMI
                    </span>
                    <p className="text-sm font-extrabold text-[#13261E] mt-0.5">
                      {userResults.bmi}
                    </p>
                    <p className="text-[11px] text-[#194B35] font-semibold truncate">
                      {userResults.bmiCategory}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF6F4]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6560] block">
                      Daily Target
                    </span>
                    <p className="text-sm font-extrabold text-[#13261E] mt-0.5">
                      {userResults.dailyCalories ? `${userResults.dailyCalories} kcal` : 'Pending'}
                    </p>
                    {userResults.macros?.protein > 0 && (
                      <p className="text-[10px] text-[#57504C] truncate">
                        P {userResults.macros.protein}g · C {userResults.macros.carbs}g
                      </p>
                    )}
                  </div>
                  <div className="p-2.5 rounded-xl bg-[#FAF6F4]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6E6560] block">
                      Goal
                    </span>
                    <p className="text-sm font-extrabold text-[#13261E] mt-0.5 truncate">
                      {userResults.goal}
                    </p>
                    <p className="text-[11px] text-[#57504C] truncate">
                      {userResults.dietaryRestrictions || 'No restrictions'}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      ) : (
        showPreAssessmentLink && (
          <Link
            to="/knowYourBody"
            className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-white/85 border border-stone-200/80 hover:border-[#194B35]/40 text-xs transition-colors"
          >
            <span className="text-[#57504C] font-medium">
              Want Dee to review your BMI &amp; calorie target first?
            </span>
            <span className="font-extrabold text-[#194B35] inline-flex items-center gap-1 shrink-0">
              <span>2-min Check</span>
              <ArrowRight size={12} />
            </span>
          </Link>
        )
      )}

      {/* Upfront Scannable Tier Cards (Tap to Open Pattern A Checkout Sheet) */}
      <section aria-label="Consultation Care Tiers" className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#57504C]">
            {eyebrowText}
          </p>
          <span className="text-[11px] font-semibold text-[#6E6560]">Tap any option to book</span>
        </div>

        <div className="space-y-3">
          {availableTierIds.map((tierId) => {
            const tier = tiers[tierId];
            const visual = TIER_VISUALS[tierId] || TIER_VISUALS.initial;
            const Icon = visual.icon;
            const isFeatured = tierId === 'initial';

            return (
              <button
                key={tierId}
                type="button"
                onClick={() => handleSelectTier(tierId)}
                className={`w-full text-left rounded-[26px] p-4 sm:p-5 bg-white border transition-all duration-200 cursor-pointer group active:scale-[0.99] flex items-center gap-3.5 sm:gap-4 ${
                  isFeatured
                    ? 'border-[#F6841F]/45 shadow-[0_12px_32px_-18px_rgba(246,132,31,0.3)] hover:border-[#F6841F]'
                    : `border-stone-200/85 shadow-[0_8px_24px_-18px_rgba(19,38,30,0.12)] ${visual.accentRing}`
                }`}
              >
                {/* Round Soft Icon Bubble */}
                <div
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full ${visual.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon size={20} />
                </div>

                {/* Title + Concise 1-line Description */}
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-[16px] sm:text-lg font-extrabold tracking-tight text-[#13261E] leading-snug">
                      {tier.title}
                    </h2>
                    {tier.badge && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FFF1E6] text-[#D45A1A]">
                        {tier.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-snug line-clamp-2">
                    {tier.durationLabel
                      ? `${tier.durationLabel.split('·')[0].trim()} · ${tier.shortDesc}`
                      : tier.shortDesc}
                  </p>
                </div>

                {/* Review Action Pill (Prices stay hidden until tapped) */}
                <div className="shrink-0 pl-1">
                  <span
                    className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-colors ${
                      isFeatured
                        ? 'bg-[#F6841F] group-hover:bg-[#e17211] text-white shadow-xs'
                        : 'bg-[#FAF6F4] group-hover:bg-[#143A28] text-[#13261E] group-hover:text-white border border-stone-200/90 group-hover:border-[#143A28]'
                    }`}
                  >
                    <span>Review</span>
                    <ArrowRight size={13} />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ================================================================ */}
      {/* PATTERN A: DISTRACTION-FREE SLIDE-UP CHECKOUT SHEET / MODAL      */}
      {/* ================================================================ */}
      <AnimatePresence>
        {activeTier && selectedTier && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#13261E]/60 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-sheet-title"
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0"
              onClick={handleCloseSheet}
            />

            {/* Sheet Panel */}
            <motion.div
              initial={{ y: '100%', opacity: 0.9 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0.9 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="relative z-10 w-full sm:max-w-lg max-h-[92svh] sm:max-h-[88vh] bg-white rounded-t-[30px] sm:rounded-[32px] shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Mobile Drag Indicator */}
              <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                <div className="w-10 h-1 rounded-full bg-stone-300" />
              </div>

              {/* Sticky Sheet Header + 1-Tap Tier Switcher */}
              <div className="px-5 pt-2 sm:pt-5 pb-3.5 border-b border-stone-100 shrink-0 space-y-3 bg-white">
                {/* Quick Switcher Pills so users can compare/switch in 1 tap */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    {availableTierIds.map((id) => {
                      const t = tiers[id];
                      const active = id === activeTier;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectTier(id)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-all whitespace-nowrap cursor-pointer border ${
                            active
                              ? 'bg-[#143A28] text-white border-[#143A28]'
                              : 'bg-[#FAF6F4] text-[#57504C] border-stone-200/80 hover:text-[#13261E]'
                          }`}
                        >
                          {TIER_VISUALS[id]?.shortTabLabel || t.title}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseSheet}
                    aria-label="Close booking sheet"
                    className="w-8 h-8 rounded-full bg-[#FAF6F4] hover:bg-stone-200/70 text-[#13261E] flex items-center justify-center shrink-0 cursor-pointer border-none transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Selected Tier Title + Price */}
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0">
                    <h2
                      id="checkout-sheet-title"
                      className="text-xl sm:text-2xl font-black tracking-tight text-[#13261E] leading-tight"
                    >
                      {selectedTier.title}
                    </h2>
                    <p className="text-xs font-semibold text-[#6E6560] mt-0.5">
                      {selectedTier.durationLabel || 'Tailored care proposal within 24 hours'}
                    </p>
                  </div>

                  {isSelectedPaid && (
                    <div className="text-right shrink-0">
                      {selectedTier.originalPriceDisplay && (
                        <span className="block text-xs font-bold text-stone-400 line-through leading-none">
                          {selectedTier.originalPriceDisplay}
                        </span>
                      )}
                      <span className="text-2xl font-black tracking-tight text-[#143A28] leading-none">
                        {selectedTier.priceDisplay}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Scrollable Sheet Body */}
              <div
                ref={sheetBodyRef}
                className="flex-1 overflow-y-auto px-5 py-4 space-y-4 bg-[#FAF6F4]/55"
              >
                {isSelectedPaid ? (
                  <>
                    {/* Compact Inclusions Card */}
                    <div className="bg-white rounded-2xl border border-stone-200/75 p-3.5 space-y-2">
                      {selectedTier.inclusions.map((item) => (
                        <div key={item} className="flex items-start gap-2 text-xs text-[#3C3734] font-medium">
                          <span className="w-4 h-4 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center shrink-0 mt-0.5">
                            <Check size={10} strokeWidth={3} />
                          </span>
                          <span>{item}</span>
                        </div>
                      ))}
                      <div className="flex items-center gap-2 pt-1.5 mt-1 border-t border-stone-100 text-[11px] text-[#6E6560] font-semibold">
                        <Clock size={12} className="text-[#F6841F] shrink-0" />
                        <span>
                          {bookingSettings?.enableCalendarBooking
                            ? 'Pick your preferred slot below'
                            : 'Tue–Sun · 10am–3pm GMT · Confirmed via WhatsApp after payment'}
                        </span>
                      </div>
                    </div>

                    {/* Optional Booking Calendar */}
                    {bookingSettings?.enableCalendarBooking && (
                      <div className="space-y-1.5">
                        <BookingCalendar
                          settings={bookingSettings}
                          selectedDate={formData.scheduledDate}
                          selectedTime={formData.scheduledTime}
                          onSelectSlot={({ date, time }) => {
                            setFormData((prev) => ({
                              ...prev,
                              scheduledDate: date,
                              scheduledTime: time
                            }));
                            if (fieldErrors.slot) {
                              setFieldErrors((prev) => ({ ...prev, slot: '' }));
                            }
                          }}
                        />
                        {fieldErrors.slot && (
                          <p className="text-xs font-semibold text-rose-600 px-1">
                            {fieldErrors.slot}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Clean 3-Field Contact Form */}
                    <div ref={formStartRef} className="bg-white rounded-2xl border border-stone-200/75 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#13261E]">
                          Your Details
                        </span>
                        <span className="text-[11px] font-medium text-[#6E6560]">
                          Auto-filled at Paystack
                        </span>
                      </div>

                      <div>
                        <label
                          htmlFor={`${source}-sheet-name`}
                          className="block text-xs font-bold text-[#57504C] mb-1"
                        >
                          Full Name *
                        </label>
                        <div className="relative">
                          <User
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                          />
                          <input
                            id={`${source}-sheet-name`}
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleInputChange}
                            placeholder={placeholders.name || 'e.g. Akosua Mensah'}
                            className={`w-full pl-9 pr-3.5 py-2.5 bg-[#FAF6F4] border rounded-xl text-sm font-medium text-[#13261E] placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                              fieldErrors.name
                                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                                : 'border-stone-200 focus:border-[#194B35] focus:ring-[#194B35]/15'
                            }`}
                          />
                        </div>
                        {fieldErrors.name && (
                          <p className="text-xs font-semibold text-rose-600 mt-1">
                            {fieldErrors.name}
                          </p>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor={`${source}-sheet-email`}
                            className="block text-xs font-bold text-[#57504C] mb-1"
                          >
                            Email *
                          </label>
                          <div className="relative">
                            <Mail
                              size={15}
                              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                            />
                            <input
                              id={`${source}-sheet-email`}
                              type="email"
                              name="email"
                              value={formData.email}
                              onChange={handleInputChange}
                              placeholder={placeholders.email || 'you@example.com'}
                              className={`w-full pl-9 pr-3.5 py-2.5 bg-[#FAF6F4] border rounded-xl text-sm font-medium text-[#13261E] placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                                fieldErrors.email
                                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                                  : 'border-stone-200 focus:border-[#194B35] focus:ring-[#194B35]/15'
                              }`}
                            />
                          </div>
                          {fieldErrors.email && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.email}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`${source}-sheet-phone`}
                            className="block text-xs font-bold text-[#57504C] mb-1"
                          >
                            WhatsApp / Phone *
                          </label>
                          <div className="relative">
                            <Phone
                              size={15}
                              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
                            />
                            <input
                              id={`${source}-sheet-phone`}
                              type="tel"
                              name="phone"
                              value={formData.phone}
                              onChange={handleInputChange}
                              placeholder={placeholders.phone || '+233 24 000 0000'}
                              className={`w-full pl-9 pr-3.5 py-2.5 bg-[#FAF6F4] border rounded-xl text-sm font-medium text-[#13261E] placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-2 transition-all ${
                                fieldErrors.phone
                                  ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/15'
                                  : 'border-stone-200 focus:border-[#194B35] focus:ring-[#194B35]/15'
                              }`}
                            />
                          </div>
                          {fieldErrors.phone && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Collapsed Optional Notes Toggle */}
                      {showOptionalNotes || formData.message ? (
                        <div>
                          <label
                            htmlFor={`${source}-sheet-message`}
                            className="block text-xs font-bold text-[#57504C] mb-1"
                          >
                            Health Notes <span className="font-normal text-stone-400">(Optional)</span>
                          </label>
                          <textarea
                            id={`${source}-sheet-message`}
                            name="message"
                            value={formData.message}
                            onChange={handleInputChange}
                            rows={2}
                            placeholder={
                              placeholders.message ||
                              'Any conditions, medications, or goals Nana Ama should know...'
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF6F4] border border-stone-200 rounded-xl text-sm font-medium text-[#13261E] placeholder:text-stone-400 focus:bg-white focus:border-[#194B35] focus:outline-none resize-none"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowOptionalNotes(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#194B35] hover:text-[#13261E] bg-transparent border-none p-0 cursor-pointer"
                        >
                          <Plus size={14} />
                          <span>Add health note or medication (optional)</span>
                        </button>
                      )}
                    </div>

                    {bookingSettings?.enableCalendarBooking &&
                      formData.scheduledDate &&
                      formData.scheduledTime && (
                        <div className="px-3.5 py-2.5 bg-[#EAF5EE] border border-[#CBE6D5] rounded-xl flex items-center justify-between text-xs">
                          <span className="font-bold text-[#13261E]">
                            Slot: {formData.scheduledDate} · {formData.scheduledTime} GMT
                          </span>
                          <span className="text-[11px] font-extrabold text-[#194B35]">Ready</span>
                        </div>
                      )}
                  </>
                ) : (
                  /* TIER 03: BESPOKE / SPECIALIST CARE */
                  <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-[#4B4440] font-medium leading-relaxed">
                      {selectedTier.description}
                    </p>

                    {selectedTier.callout && (
                      <Link
                        to={selectedTier.callout.to}
                        onClick={() => setActiveTier(null)}
                        className="p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FAD4B7] flex items-center justify-between gap-3 transition-colors hover:bg-[#ffe8d6]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#13261E]">
                            {selectedTier.callout.title}
                          </p>
                          <p className="text-[11px] font-medium text-[#57504C] mt-0.5">
                            {selectedTier.callout.subtitle}
                          </p>
                        </div>
                        <span className="text-xs font-extrabold text-[#D45A1A] inline-flex items-center gap-1 shrink-0">
                          <span>{selectedTier.callout.linkText}</span>
                          <ArrowRight size={13} />
                        </span>
                      </Link>
                    )}

                    {inquirySubmitted ? (
                      <div className="p-5 rounded-2xl bg-[#EAF5EE] border border-[#CBE6D5] text-center space-y-3">
                        <CheckCircle2 size={32} className="text-[#194B35] mx-auto" />
                        <div className="space-y-1">
                          <h3 className="text-base font-extrabold text-[#13261E]">
                            Care Inquiry Received
                          </h3>
                          <p className="text-xs sm:text-sm text-[#3C5949] font-medium">
                            We sent a confirmation to{' '}
                            <strong className="font-bold text-[#13261E]">{formData.email}</strong>.
                            Nana Ama&apos;s team will reply within 24 hours.
                          </p>
                        </div>
                        <div className="pt-1 flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInquirySubmitted(false)}
                            className="px-4 py-2 text-xs font-bold bg-white border border-stone-200 rounded-full text-[#13261E] hover:bg-stone-50 cursor-pointer"
                          >
                            Send Another Note
                          </button>
                          {onOpenWhatsApp && (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTier(null);
                                onOpenWhatsApp();
                              }}
                              className="px-4 py-2 text-xs font-bold bg-[#143A28] text-white rounded-full hover:bg-[#0e2a1d] cursor-pointer border-none"
                            >
                              Chat on WhatsApp
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <form
                        id={`${source}-custom-inquiry-form`}
                        ref={formStartRef}
                        onSubmit={handleInquirySubmit}
                        className="bg-white rounded-2xl border border-stone-200/75 p-4 space-y-3.5"
                      >
                        {customTopics.length > 0 && (
                          <div>
                            <span className="block text-xs font-bold text-[#57504C] mb-2">
                              Focus Area
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {customTopics.map((topic) => (
                                <button
                                  key={topic}
                                  type="button"
                                  onClick={() => setInquiryTopic(topic)}
                                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                                    inquiryTopic === topic
                                      ? 'bg-[#143A28] text-white border-[#143A28]'
                                      : 'bg-[#FAF6F4] text-[#57504C] border-stone-200 hover:border-stone-300'
                                  }`}
                                >
                                  {topic}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`${source}-name-custom`}
                              className="block text-xs font-bold text-[#57504C] mb-1"
                            >
                              Full Name *
                            </label>
                            <input
                              id={`${source}-name-custom`}
                              type="text"
                              name="name"
                              value={formData.name}
                              onChange={handleInputChange}
                              placeholder="Your name or organization"
                              className="w-full px-3.5 py-2.5 bg-[#FAF6F4] border border-stone-200 rounded-xl text-sm font-medium text-[#13261E] focus:bg-white focus:border-[#194B35] focus:outline-none"
                            />
                            {fieldErrors.name && (
                              <p className="text-xs font-semibold text-rose-600 mt-1">
                                {fieldErrors.name}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`${source}-phone-custom`}
                              className="block text-xs font-bold text-[#57504C] mb-1"
                            >
                              WhatsApp / Phone *
                            </label>
                            <input
                              id={`${source}-phone-custom`}
                              type="tel"
                              name="phone"
                              value={formData.phone}
                              onChange={handleInputChange}
                              placeholder="+233 24 000 0000"
                              className="w-full px-3.5 py-2.5 bg-[#FAF6F4] border border-stone-200 rounded-xl text-sm font-medium text-[#13261E] focus:bg-white focus:border-[#194B35] focus:outline-none"
                            />
                            {fieldErrors.phone && (
                              <p className="text-xs font-semibold text-rose-600 mt-1">
                                {fieldErrors.phone}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={`${source}-email-custom`}
                            className="block text-xs font-bold text-[#57504C] mb-1"
                          >
                            Email Address *
                          </label>
                          <input
                            id={`${source}-email-custom`}
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            placeholder="you@example.com"
                            className="w-full px-3.5 py-2.5 bg-[#FAF6F4] border border-stone-200 rounded-xl text-sm font-medium text-[#13261E] focus:bg-white focus:border-[#194B35] focus:outline-none"
                          />
                          {fieldErrors.email && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.email}
                            </p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor={`${source}-message-custom`}
                            className="block text-xs font-bold text-[#57504C] mb-1"
                          >
                            How can we help? *
                          </label>
                          <textarea
                            id={`${source}-message-custom`}
                            name="message"
                            value={formData.message}
                            onChange={handleInputChange}
                            rows={3}
                            placeholder={
                              selectedTier.messagePlaceholder ||
                              'Share your clinical goals, family size, or corporate event details...'
                            }
                            className="w-full px-3.5 py-2.5 bg-[#FAF6F4] border border-stone-200 rounded-xl text-sm font-medium text-[#13261E] focus:bg-white focus:border-[#194B35] focus:outline-none resize-none"
                          />
                          {fieldErrors.message && (
                            <p className="text-xs font-semibold text-rose-600 mt-1">
                              {fieldErrors.message}
                            </p>
                          )}
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>

              {/* Sticky Thumb-Friendly Action Footer */}
              {(!inquirySubmitted || isSelectedPaid) && (
                <div className="px-5 py-3.5 border-t border-stone-100 bg-white shrink-0 space-y-2">
                  {isSelectedPaid ? (
                    <>
                      <button
                        type="button"
                        disabled={isSubmittingCheckout}
                        onClick={() => handleCheckout(activeTier)}
                        className="w-full py-3.5 px-6 rounded-full bg-[#F6841F] hover:bg-[#e17211] active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-[0_12px_28px_rgba(246,132,31,0.3)] transition-all flex items-center justify-center gap-2 cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSubmittingCheckout ? (
                          <>
                            <Loader2 size={17} className="animate-spin" />
                            <span>Opening Paystack...</span>
                          </>
                        ) : (
                          <>
                            <Lock size={15} />
                            <span>Pay {selectedTier.priceDisplay} · MoMo or Card</span>
                            <ArrowRight size={16} />
                          </>
                        )}
                      </button>
                      <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-[#6E6560]">
                        <ShieldCheck size={13} className="text-[#194B35]" />
                        <span>Secured by Paystack · Instant email confirmation</span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="submit"
                        form={`${source}-custom-inquiry-form`}
                        disabled={isSubmittingInquiry}
                        className="flex-1 py-3.5 px-5 rounded-full bg-[#143A28] hover:bg-[#0e2a1d] text-white font-extrabold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer border-none disabled:opacity-60"
                      >
                        {isSubmittingInquiry ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <span>Send Care Inquiry</span>
                            <ArrowRight size={15} />
                          </>
                        )}
                      </button>

                      {onOpenWhatsApp && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTier(null);
                            onOpenWhatsApp();
                          }}
                          className="py-3.5 px-4 rounded-full bg-[#FAF6F4] hover:bg-stone-200/70 border border-stone-200 text-[#13261E] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                        >
                          <MessageCircle size={15} className="text-[#194B35]" />
                          <span>WhatsApp</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
