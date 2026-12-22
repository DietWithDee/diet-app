import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import SEO from '../../Components/SEO';
import {
  ShieldCheck,
  ChevronDown,
  Activity,
  HeartHandshake,
  UtensilsCrossed,
  ArrowRight,
  ExternalLink,
  Sparkles,
  MessageCircle
} from 'lucide-react';
import { useAuth } from '../../AuthContext';
import { safeLogEvent } from '../../firebaseConfig';
import { getBookingSettings, DEFAULT_BOOKING_SETTINGS } from '../../firebaseBookingUtils';
import diabetesPromo from '../../assets/diabetes.jpg';
import homeHeroImg from '../../assets/images/homeimg1.jpg';
import OnTrackModal from '../../Components/OnTrackModal';
import WhatsAppPopup from '../../Components/WhatsAppPopup';
import ConsultationLedger from '../../Components/ConsultationLedger';
import FullyBooked from '../FullyBooked/FullyBooked';
import {
  computeResultsFromProfile,
  getStoredTestResults,
  DEFAULT_USER_RESULTS
} from '../../utils/bookingProfile';
import { useClientCount } from '../../utils/clientStats';

// Configurable Paystack checkout fallback links for OnTrack consultations
export const PAYSTACK_ONTRACK_INITIAL_URL = 'https://paystack.shop/pay/ontrackbook';
export const PAYSTACK_ONTRACK_FOLLOWUP_URL = 'https://paystack.shop/pay/ontrackfollow';

const ONTRACK_CARE_TIERS = {
  initial: {
    id: 'initial',
    paystackTier: 'ontrack_initial',
    amountGhs: 600,
    num: '01',
    eyebrow: 'NEW CLIENTS',
    badge: 'Most Popular',
    title: 'Initial Deep-Dive Assessment',
    shortDesc: 'A1c review & custom Ghanaian blood-sugar meal plan',
    priceDisplay: 'GH₵ 600',
    originalPriceDisplay: 'GH₵ 800',
    durationLabel: '45-min 1-on-1 · One-time',
    analyticsItemName: 'OnTrack Diabetes Initial Consultation',
    analyticsCategory: 'Diabetes Medical Nutrition Therapy',
    fallbackUrl: PAYSTACK_ONTRACK_INITIAL_URL,
    inclusions: [
      'Detailed A1c & medication examination',
      'Tailored Ghanaian meal plan & carb portions',
      'Direct OnTrack app target calibration'
    ]
  },
  followup: {
    id: 'followup',
    paystackTier: 'ontrack_followup',
    amountGhs: 300,
    num: '02',
    eyebrow: 'RETURNING CLIENTS',
    title: 'Follow-Up Accountability',
    shortDesc: 'Fasting sugar review, portion tweaks & craving fixes',
    priceDisplay: 'GH₵ 300',
    originalPriceDisplay: 'GH₵ 400',
    durationLabel: '25-min 1-on-1 · Returning clients',
    analyticsItemName: 'OnTrack Diabetes Follow-Up Consultation',
    analyticsCategory: 'Diabetes Medical Nutrition Therapy',
    fallbackUrl: PAYSTACK_ONTRACK_FOLLOWUP_URL,
    inclusions: [
      'Fasting sugar logs & glucose trend analysis',
      'Portion adjustments & craving fixes',
      'Ongoing WhatsApp support & check-in'
    ]
  },
  custom: {
    id: 'custom',
    num: '03',
    eyebrow: 'BESPOKE CARE',
    title: 'Custom & Family Diabetes Care',
    shortDesc: 'Senior parents, Type 1, gestational, or bundles',
    description:
      'Booking on behalf of an aging parent, managing gestational or Type 1 diabetes, or looking for a multi-session glycemic care bundle? Send a quick note and we will recommend the right care plan.',
    topics: [
      'Type 2 & A1c Care',
      'Senior / Aging Parent',
      'Type 1 / Child & Teen',
      'Gestational Diabetes'
    ],
    messagePlaceholder:
      'Share current blood sugar readings, medications (e.g. Metformin/insulin), or who you are booking for...',
    callout: {
      title: 'Looking for general wellness or weight consultations?',
      subtitle: 'Book our standard 1-on-1 clinical nutrition consultations instead.',
      linkText: 'View Standard Care',
      to: '/contactUs'
    }
  }
};

// Soft Rounded Accordion FAQ Item
const FaqItem = ({ question, answer, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-stone-200/80 bg-white rounded-3xl overflow-hidden transition-all duration-200 shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-5 py-4 text-left cursor-pointer bg-transparent border-none font-montserrat"
      >
        <span className="text-sm font-extrabold text-[#13261E] pr-4">{question}</span>
        <div
          className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center transition-all duration-200 ${
            open ? 'bg-[#143A28] text-white rotate-180' : 'bg-[#FAF6F4] text-[#57504C]'
          }`}
        >
          <ChevronDown size={15} />
        </div>
      </button>
      {open && (
        <div className="px-5 pb-4 text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
          <p>{answer}</p>
        </div>
      )}
    </div>
  );
};

const OnTrack = () => {
  const clientCount = useClientCount();
  const location = useLocation();
  const { user, userProfile } = useAuth();
  const bookingSectionRef = useRef(null);

  const [bookingSettings, setBookingSettings] = useState(DEFAULT_BOOKING_SETTINGS);
  const [isFullyBooked, setIsFullyBooked] = useState(false);
  const [showOnTrackModal, setShowOnTrackModal] = useState(false);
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

  // Log page view analytics & fetch live booking/calendar availability
  useEffect(() => {
    safeLogEvent('view_promotion', {
      promotion_id: 'ontrack_diabetes_consultation',
      promotion_name: 'OnTrack Brand Diabetes Consultation Page',
      location_id: 'ontrack_page'
    });

    const loadBookingSettings = async () => {
      try {
        const result = await getBookingSettings();
        if (result.success) {
          setBookingSettings(result.settings);
          setIsFullyBooked(!result.settings.isOpen);
        }
      } catch (err) {
        console.warn('Could not fetch booking settings on OnTrack page:', err);
      }
    };
    loadBookingSettings();
  }, []);

  if (isFullyBooked) {
    return <FullyBooked />;
  }

  return (
    <>
      <SEO
        title="OnTrack Diabetes Nutrition Consultation | DietWithDee"
        description="Stabilize blood sugar and lower A1c without giving up local foods. 1-on-1 Clinical Dietitian consultations with Nana Ama Dwamena for Type 2 diabetes & pre-diabetes."
        keywords="Diabetes Dietitian Ghana, Lower Blood Sugar, Type 2 Diabetes Meal Plan, Nana Ama Dwamena, OnTrack Consultation, A1c Reduction Ghana"
        image="https://dietwithdee.org/LOGO.webp"
        url="https://dietwithdee.org/ontrack"
        jsonLd={[
          {
            '@context': 'https://schema.org',
            '@type': 'MedicalWebPage',
            name: 'OnTrack Diabetes Nutrition Care by DietWithDee',
            url: 'https://dietwithdee.org/ontrack',
            specialty: 'DietNutrition',
            about: {
              '@type': 'MedicalCondition',
              name: 'Type 2 Diabetes'
            },
            author: {
              '@type': 'Person',
              name: 'Nana Ama Dwamena',
              jobTitle: 'Registered Dietitian'
            }
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'Do I have to stop eating Ghanaian meals like yam or banku?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'No. You will learn the exact portion ratios and vegetable pairings that let you enjoy local Ghanaian meals while keeping blood sugar steady.'
                }
              },
              {
                '@type': 'Question',
                name: 'What happens immediately after I pay?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'You receive an instant confirmation receipt, and our team reaches out via WhatsApp within 24 hours to confirm your session time.'
                }
              },
              {
                '@type': 'Question',
                name: 'Can I book on behalf of an aging parent or spouse?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. Enter their details in the booking sheet—you are welcome to join the video session alongside them.'
                }
              }
            ]
          }
        ]}
      />

      <div className="min-h-screen bg-[#FAF6F4] text-[#13261E] font-montserrat selection:bg-[#F6841F] selection:text-white pt-[78px] sm:pt-28 pb-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-10 sm:space-y-14">
          {/* ============================================================== */}
          {/* 1. COMPACT MOBILE-FIRST HERO                                   */}
          {/* ============================================================== */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-3.5 text-left">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF5EE] text-[#194B35] text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.16em]">
                <Sparkles size={11} className="text-[#F6841F]" />
                <span>OnTrack × DietWithDee · Diabetes Care</span>
              </span>

              <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-[#13261E] leading-[1.04]">
                Blood sugar on track.{' '}
                <span className="font-serif-cormorant italic font-semibold text-[#D45A1A]">
                  Without starving.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-[#57504C] font-medium leading-relaxed max-w-xl">
                Work 1-on-1 with Registered Dietitian{' '}
                <strong className="font-bold text-[#13261E]">Nana Ama Dwamena</strong> to steady
                glucose spikes and lower A1c—using the Ghanaian dishes you love.
              </p>

              {/* Compact Mobile Dietitian Trust Pill (Replaces giant photo block on mobile) */}
              <div className="lg:hidden flex items-center gap-3 p-2.5 pr-4 rounded-full bg-white border border-stone-200/80 shadow-2xs w-fit">
                <img
                  src={homeHeroImg}
                  alt="Nana Ama Dwamena, RD"
                  className="w-10 h-10 rounded-full object-cover object-top shrink-0"
                />
                <div className="leading-tight">
                  <p className="text-xs font-extrabold text-[#13261E]">Nana Ama Dwamena, RD</p>
                  <p className="text-[11px] font-semibold text-[#57504C]">
                    ★★★★★ · {clientCount}+ clients guided
                  </p>
                </div>
              </div>
            </div>

            {/* Desktop Framed Portrait Card */}
            <div className="hidden lg:flex lg:col-span-5 justify-end">
              <div className="w-full max-w-[290px] overflow-hidden rounded-[28px] border border-stone-200/85 bg-white shadow-md">
                <img
                  src={homeHeroImg}
                  alt="Nana Ama Dwamena - Registered Clinical Dietitian"
                  className="w-full h-56 object-cover object-top block"
                />
                <div className="p-4 text-center space-y-0.5">
                  <p className="font-extrabold text-[#13261E] text-sm">Nana Ama Dwamena, RD</p>
                  <p className="text-[11px] font-semibold text-[#6E6560]">
                    Licensed Clinical Dietitian · {clientCount}+ Clients
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 2. BOOKING TIER PICKER (MOVED RIGHT TO THE TOP FOR MOBILE!)    */}
          {/* ============================================================== */}
          <section ref={bookingSectionRef} id="booking-section" className="scroll-mt-24 space-y-4">
            <ConsultationLedger
              tiers={ONTRACK_CARE_TIERS}
              bookingSettings={bookingSettings}
              user={user}
              userProfile={userProfile}
              userResults={userResults}
              hasCalculatedResults={hasCalculatedResults}
              initialTier={initialTier}
              source="ontrack"
              isOntrack
              eyebrowText="Select a diabetes session"
              inquiryAnalyticsSource="ontrack_tier_03"
              placeholders={{
                name: 'e.g. Kwame Mensah',
                message: 'Current readings, medications (e.g. Metformin), or goals...'
              }}
              onOpenWhatsApp={() => setShowWhatsAppPopup(true)}
            />

            {/* Quiet Help Strip */}
            <div className="bg-white/85 rounded-2xl border border-stone-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#57504C]">
                Synced with the{' '}
                <button
                  type="button"
                  onClick={() => setShowOnTrackModal(true)}
                  className="font-extrabold text-[#194B35] underline underline-offset-2 bg-transparent border-none p-0 cursor-pointer"
                >
                  OnTrack App
                </button>{' '}
                for live glucose tracking.
              </span>
              <button
                type="button"
                onClick={() => setShowWhatsAppPopup(true)}
                className="inline-flex items-center gap-1.5 font-extrabold text-[#194B35] hover:text-[#13261E] bg-transparent border-none p-0 cursor-pointer"
              >
                <MessageCircle size={13} />
                <span>Ask on WhatsApp</span>
              </button>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 3. COMPACT 4-STAT STRIP                                        */}
          {/* ============================================================== */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { stat: '94%', label: 'Lower Fasting Glucose', color: 'text-[#D45A1A]', bg: 'bg-[#FFF1E6]' },
              { stat: '1-on-1', label: 'Private Dietitian Care', color: 'text-[#194B35]', bg: 'bg-[#EAF5EE]' },
              { stat: '0', label: 'Starvation Diets', color: 'text-[#A83A57]', bg: 'bg-[#FCECEF]' },
              { stat: '35+', label: 'Ghanaian Meal Guides', color: 'text-[#9A6314]', bg: 'bg-[#FDF5E4]' }
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white rounded-[24px] border border-stone-200/75 p-4 text-center space-y-1 shadow-2xs"
              >
                <div className={`text-2xl sm:text-3xl font-black tracking-tight ${item.color}`}>
                  {item.stat}
                </div>
                <p className="text-[11px] sm:text-xs font-bold text-[#13261E] leading-snug">
                  {item.label}
                </p>
              </div>
            ))}
          </section>

          {/* ============================================================== */}
          {/* 4. HOW IT WORKS — COMPACT 2x2 SOFT CARDS                       */}
          {/* ============================================================== */}
          <section className="space-y-5">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#FFF1E6] text-[#D45A1A] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                How It Works
              </span>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[#13261E]">
                Practical blood-sugar control for your kitchen.
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="bg-white border border-stone-200/80 rounded-[26px] p-5 flex items-start gap-3.5 shadow-2xs">
                <div className="w-11 h-11 rounded-full bg-[#FFF1E6] text-[#D45A1A] flex items-center justify-center shrink-0">
                  <Activity size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#13261E]">
                    Smart Carb Mapping
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                    Exact plantain, yam, brown rice, and banku portions that stop post-meal spikes.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowOnTrackModal(true)}
                className="text-left bg-white border border-stone-200/80 hover:border-[#194B35]/40 rounded-[26px] p-5 flex items-start gap-3.5 shadow-2xs transition-colors cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center shrink-0">
                  <ShieldCheck size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#13261E] inline-flex items-center gap-1">
                    <span>Synced with OnTrack App</span>
                    <ArrowRight size={13} className="text-[#194B35]" />
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                    Log meals and glucose readings so Nana Ama can spot trends and adjust quickly.
                  </p>
                </div>
              </button>

              <div className="bg-white border border-stone-200/80 rounded-[26px] p-5 flex items-start gap-3.5 shadow-2xs">
                <div className="w-11 h-11 rounded-full bg-[#FDF5E4] text-[#9A6314] flex items-center justify-center shrink-0">
                  <UtensilsCrossed size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#13261E]">
                    The Local Plate Method
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                    No expensive foreign diets—just everyday Ghanaian meals paired with fiber &amp;
                    protein.
                  </p>
                </div>
              </div>

              <div className="bg-white border border-stone-200/80 rounded-[26px] p-5 flex items-start gap-3.5 shadow-2xs">
                <div className="w-11 h-11 rounded-full bg-[#FCECEF] text-[#A83A57] flex items-center justify-center shrink-0">
                  <HeartHandshake size={20} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-[#13261E]">
                    WhatsApp Guidance
                  </h3>
                  <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                    Snap plate photos and get timely feedback from Nana Ama when cravings hit.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 5. SELF-GUIDED OPTION                                          */}
          {/* ============================================================== */}
          <section className="bg-[#143A28] text-white rounded-[30px] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-md">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white/12 text-[#F7D78C] text-[10px] font-extrabold uppercase tracking-[0.16em]">
                Self-Guided Plan
              </span>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                Prefer a self-guided meal guide?
              </h3>
              <p className="text-xs sm:text-sm text-emerald-100/90 font-medium leading-relaxed">
                Get the <strong>Blood Sugar Balance Plan</strong> built for Type 2 diabetes with
                Ghanaian staples.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <a
                href="https://paystack.com/buy/blood-sugar-balance-plan"
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Buy Guide · GH₵ 299</span>
                <ExternalLink size={14} />
              </a>
              <Link
                to="/plans"
                className="px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center transition-colors"
              >
                All Plans
              </Link>
            </div>
          </section>

          {/* ============================================================== */}
          {/* 6. CLIENT STORY & COMPACT FAQs                                 */}
          {/* ============================================================== */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white border border-stone-200/80 rounded-[28px] p-6 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="px-3 py-1 bg-[#FFF1E6] text-[#D45A1A] text-[10px] font-extrabold uppercase tracking-wider rounded-full">
                  Client Story
                </span>
                <div className="text-amber-500 text-xs">★★★★★</div>
              </div>

              <blockquote className="text-sm sm:text-base font-medium text-[#13261E] leading-relaxed">
                “My doctor was surprised at my last quarterly review. My fasting sugar dropped from
                11.2 to 6.1 mmol/L. Nana Ama taught me how to enjoy banku and kontomire without
                spikes.”
              </blockquote>

              <p className="text-xs font-extrabold text-[#57504C] pt-1 border-t border-stone-100">
                Kwame A., 54 · Accra
              </p>
            </div>

            <div className="lg:col-span-7 space-y-2.5">
              {[
                {
                  q: 'Do I have to stop eating Ghanaian meals like yam or banku?',
                  a: 'No! You will learn the exact portion ratios and vegetable pairings that let you enjoy local meals while keeping blood sugar steady.'
                },
                {
                  q: 'What happens immediately after I pay?',
                  a: 'You receive an instant confirmation receipt, and our team reaches out via WhatsApp within 24 hours to confirm your session time.'
                },
                {
                  q: 'Can I book on behalf of an aging parent or spouse?',
                  a: 'Yes! Enter their details in the booking sheet—you are welcome to join the video session alongside them.'
                }
              ].map((faq, i) => (
                <FaqItem key={faq.q} question={faq.q} answer={faq.a} defaultOpen={i === 0} />
              ))}
            </div>
          </section>

          {/* ============================================================== */}
          {/* 7. DIABETES PROGRAM VISUAL                                     */}
          {/* ============================================================== */}
          <section className="flex flex-col items-center">
            <div className="w-full max-w-3xl bg-white border border-stone-200/80 rounded-[28px] p-3 sm:p-4 shadow-2xs overflow-hidden">
              <img
                src={diabetesPromo}
                alt="OnTrack Diabetes Nutrition Support Program"
                loading="lazy"
                className="w-full h-auto object-contain rounded-2xl block mx-auto"
              />
            </div>
          </section>
        </div>
      </div>

      <OnTrackModal isOpen={showOnTrackModal} onClose={() => setShowOnTrackModal(false)} />

      <WhatsAppPopup
        isOpen={showWhatsAppPopup}
        onClose={() => setShowWhatsAppPopup(false)}
        onConfirm={() => {
          safeLogEvent('contact', { method: 'WhatsApp', source: 'ontrack' });
          window.open(
            'https://wa.me/233592330870?text=Hello%2C%20I%E2%80%99d%20like%20to%20inquire%20about%20OnTrack%20Diabetes%20Care%20with%20Diet%20with%20Dee',
            '_blank',
            'noopener,noreferrer'
          );
          setShowWhatsAppPopup(false);
        }}
      />
    </>
  );
};

export default OnTrack;
