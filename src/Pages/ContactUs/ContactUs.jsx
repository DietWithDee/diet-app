import React, { useState, useEffect } from 'react';
import SEO from '../../Components/SEO';
import { Mail, Phone, MessageCircle, Sparkles } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import FullyBooked from '../FullyBooked/FullyBooked';
import Offline from '../Offline/Offline';
import { getBookingSettings } from '../../firebaseBookingUtils';
import { useAuth } from '../../AuthContext';
import WhatsAppPopup from '../../Components/WhatsAppPopup';
import ConsultationLedger from '../../Components/ConsultationLedger';
import TestimonialsCarousel from '../../Components/TestimonialsCarousel';
import {
  computeResultsFromProfile,
  getStoredTestResults,
  DEFAULT_USER_RESULTS
} from '../../utils/bookingProfile';
import { safeLogEvent } from '../../firebaseConfig';

const CONTACT_CARE_TIERS = {
  initial: {
    id: 'initial',
    paystackTier: 'initial',
    amountGhs: 800,
    num: '01',
    eyebrow: 'NEW CLIENTS',
    badge: 'Most Popular',
    title: 'Initial Consultation',
    shortDesc: 'Full assessment & tailored Ghanaian meal plan',
    priceDisplay: 'GH₵ 800',
    originalPriceDisplay: 'GH₵ 1,000',
    durationLabel: '45-min 1-on-1 · One-time',
    analyticsItemName: 'Initial Consultation',
    analyticsCategory: 'Clinical Nutrition Consultation',
    fallbackUrl: 'https://paystack.shop/pay/bookdee',
    inclusions: [
      'Comprehensive clinical & dietary assessment',
      'Personalized Ghanaian meal plan & portions',
      'Food diary setup & written care summary'
    ]
  },
  followup: {
    id: 'followup',
    paystackTier: 'followup',
    amountGhs: 400,
    num: '02',
    eyebrow: 'RETURNING CLIENTS',
    title: 'Follow-Up Session',
    shortDesc: 'Progress check-in & meal plan adjustments',
    priceDisplay: 'GH₵ 400',
    originalPriceDisplay: null,
    durationLabel: '25-min 1-on-1 · Returning clients',
    analyticsItemName: 'Follow-Up Session',
    analyticsCategory: 'Clinical Nutrition Consultation',
    fallbackUrl: 'https://paystack.shop/pay/follow-up',
    inclusions: [
      'Progress, weight & symptom review',
      'Meal plan & portion adjustments',
      '1-on-1 personalized nutrition counselling'
    ]
  },
  custom: {
    id: 'custom',
    num: '03',
    eyebrow: 'BESPOKE CARE',
    title: 'Custom & Specialist Care',
    shortDesc: 'Clinical conditions, families, or corporate',
    description:
      'Need ongoing clinical nutrition care, family/couples coaching, or corporate wellness? Send a short note and our team will reply with a tailored plan and quote.',
    topics: [
      'Clinical / Medical Nutrition',
      'Family / Couples Plan',
      'Corporate Wellness',
      'Ongoing Care Bundle'
    ],
    messagePlaceholder: 'Share your clinical goals, family size, or corporate event details...',
    callout: {
      title: 'Managing Type 2 diabetes or blood sugar?',
      subtitle: 'Explore our specialized OnTrack Diabetes Care package.',
      linkText: 'View OnTrack',
      to: '/ontrack'
    }
  }
};

const ContactUs = () => {
  const location = useLocation();
  const { user, userProfile } = useAuth();

  const [isFullyBooked, setIsFullyBooked] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [bookingSettings, setBookingSettings] = useState(null);
  const [showWhatsAppPopup, setShowWhatsAppPopup] = useState(false);

  const initialTier = (() => {
    const tierParam = new URLSearchParams(location.search).get('tier');
    return tierParam && ['initial', 'followup', 'custom'].includes(tierParam) ? tierParam : null;
  })();

  const storedTestResults = getStoredTestResults();
  const profileComputed = computeResultsFromProfile(userProfile);
  const userResults =
    location.state?.userResults || profileComputed || storedTestResults || DEFAULT_USER_RESULTS;

  const hasCalculatedResults = !!(
    location.state?.userResults ||
    profileComputed ||
    (storedTestResults?.bmi && storedTestResults.bmi !== 0)
  );

  const checkAvailability = async () => {
    safeLogEvent('add_shipping_info', {
      value: 800,
      currency: 'GHS'
    });

    try {
      const result = await getBookingSettings();
      if (result.success) {
        setIsOffline(false);
        setBookingSettings(result.settings);
        setIsFullyBooked(!result.settings.isOpen);
      } else {
        console.warn('Booking check failed:', result.error);
        setIsOffline(true);
      }
    } catch (error) {
      console.error('Error checking booking status:', error);
      setIsOffline(true);
    }
  };

  useEffect(() => {
    checkAvailability();
  }, []);

  if (isOffline) {
    return <Offline onRetry={checkAvailability} />;
  }

  if (isFullyBooked) {
    return <FullyBooked />;
  }

  return (
    <>
      <SEO
        title="Book a Consultation | DietWithDee Clinical Nutrition"
        description="Book your private 1-on-1 clinical nutrition consultation with Registered Dietitian Nana Ama Dwamena. Tailored Ghanaian meal plans and secure Paystack checkout."
        keywords="Contact DietWithDee, Book Consultation, Ghana Dietitian, Nana Ama Dwamena, Nutrition Advice"
        image="https://dietwithdee.org/LOGO.webp"
        url="https://dietwithdee.org/contactUs"
      />

      <div className="min-h-screen bg-[#FAF6F4] text-[#13261E] font-montserrat pt-[78px] sm:pt-28 pb-28 selection:bg-[#F6841F] selection:text-white">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">
          {/* 1. COMPACT, MODERN HEADER */}
          <header className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#194B35] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em]">
              <Sparkles size={11} className="text-[#F6841F]" />
              <span>1-on-1 Clinical Nutrition</span>
            </span>

            <h1 className="text-3xl sm:text-5xl font-serif-cormorant font-bold tracking-tight text-[#13261E] leading-[1.06]">
              Book your <span className="text-[#D45A1A]">1-on-1</span> session.
            </h1>

            <p className="text-sm sm:text-base text-[#57504C] font-medium leading-relaxed">
              Virtual care led by{' '}
              <strong className="font-bold text-[#13261E]">Nana Ama Dwamena, RD</strong>—tailored
              to your routine and real Ghanaian meals.
            </p>
          </header>

          {/* 2. SCANNABLE TIER PICKER + PATTERN A SLIDE-UP CHECKOUT SHEET */}
          <ConsultationLedger
            tiers={CONTACT_CARE_TIERS}
            bookingSettings={bookingSettings}
            user={user}
            userProfile={userProfile}
            userResults={userResults}
            hasCalculatedResults={hasCalculatedResults}
            initialTier={initialTier}
            source="contact_us"
            inquiryAnalyticsSource="contact_us_tier_03"
            onOpenWhatsApp={() => setShowWhatsAppPopup(true)}
          />

          {/* 3. QUIET DIRECT HELP BAR (CLEANLY AWAY FROM FLOATING CHAT BUBBLE) */}
          <div className="bg-white/85 rounded-2xl border border-stone-200/80 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-bold text-[#13261E]">Have a quick question?</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-bold">
              <button
                type="button"
                onClick={() => setShowWhatsAppPopup(true)}
                className="inline-flex items-center gap-1.5 text-[#194B35] hover:text-[#13261E] bg-transparent border-none p-0 cursor-pointer"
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
                <span>Email</span>
              </a>
            </div>
          </div>

          {/* 4. SWIPING CLIENT TESTIMONIALS */}
          <div className="bg-white/80 rounded-[30px] border border-stone-200/75 p-5 sm:p-7">
            <TestimonialsCarousel id="consultation-testimonials" compact />
          </div>
        </div>
      </div>

      <WhatsAppPopup
        isOpen={showWhatsAppPopup}
        onClose={() => setShowWhatsAppPopup(false)}
        onConfirm={() => {
          safeLogEvent('contact', { method: 'WhatsApp' });
          window.open(
            'https://wa.me/233592330870?text=Hello%2C%20I%E2%80%99d%20like%20to%20book%20a%20session%20with%20Diet%20with%20Dee',
            '_blank',
            'noopener,noreferrer'
          );
          setShowWhatsAppPopup(false);
        }}
      />
    </>
  );
};

export default ContactUs;
