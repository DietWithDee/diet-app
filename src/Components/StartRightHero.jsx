import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  MessageCircle,
  Sparkles,
  Users
} from 'lucide-react';
import startRightHeroImg from '../assets/startright/StartRight1.jpg';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
  }
};

const StartRightHero = ({
  cohortName = 'StartRight 2027 Cohort',
  durationWeeks = 8,
  startDateLabel = 'February 2027',
  priceFormatted = '1,200',
  compareAtPriceFormatted = '1,500',
  clientCount = 731,
  fadeToColor = '#FAF6F4',
  description,
  primaryLabel,
  secondaryLabel = "See What's Included",
  onPrimaryClick,
  onSecondaryClick,
  showTrustPills = true,
  showMetricsStrip = true
}) => {
  const ctaText = primaryLabel || `Reserve Your Spot · GH₵ ${priceFormatted}`;

  return (
    <div style={{ backgroundColor: fadeToColor }}>
      {/* FULL-BLEED FADING HERO WITH WRAPPED-INSPIRED TYPOGRAPHY */}
      <section
        className="relative pt-[64px] min-h-[88svh] sm:min-h-[86vh] lg:min-h-[700px] xl:min-h-[760px] flex items-end lg:items-center overflow-hidden"
        style={{ backgroundColor: fadeToColor }}
      >
        {/* Soft studio aura backdrop behind image */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 78% 28%, rgba(244,182,194,0.22), rgba(232,222,216,0.38) 46%, ${fadeToColor} 85%)`
          }}
          aria-hidden="true"
        />

        {/* Mobile & Tablet (< lg): Upper-shifted, zoomed fading portrait so her face sits cleanly above the hero copy */}
        <div
          className="absolute inset-x-0 -top-20 sm:-top-24 h-[68svh] sm:h-[72vh] lg:hidden pointer-events-none overflow-hidden"
          aria-hidden="true"
        >
          <img
            src={startRightHeroImg}
            alt="Registered Dietitian Nana Ama Dwamena in white clinical lab coat"
            className="w-full h-full object-cover object-[50%_36%] scale-[1.22] origin-[50%_38%]"
          />
          {/* Top gentle veil under fixed navbar */}
          <div
            className="absolute inset-x-0 top-16 h-20"
            style={{
              background: `linear-gradient(to bottom, ${fadeToColor}a6 0%, ${fadeToColor}1f 60%, transparent 100%)`
            }}
          />
          {/* Deep silky bottom fade so bold Hero text rests cleanly below her face */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to top, ${fadeToColor} 0%, ${fadeToColor} 16%, ${fadeToColor}e0 32%, ${fadeToColor}61 48%, transparent 64%)`
            }}
          />
        </div>

        {/* Desktop (>= lg): Full-height right-anchored fading portrait looking left toward Hero copy */}
        <div
          className="hidden lg:block absolute inset-y-0 left-[32%] xl:left-[37%] right-0 pointer-events-none"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 16%, black 38%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 16%, black 38%)'
          }}
          aria-hidden="true"
        >
          <img
            src={startRightHeroImg}
            alt="Registered Dietitian Nana Ama Dwamena in white clinical lab coat"
            className="w-full h-full object-cover object-[52%_36%] scale-[1.06] origin-[52%_34%]"
          />
          {/* Seamless bottom fade into the page canvas */}
          <div
            className="absolute inset-x-0 bottom-0 h-44"
            style={{
              background: `linear-gradient(to top, ${fadeToColor} 0%, ${fadeToColor}d1 38%, transparent 100%)`
            }}
          />
          {/* Soft left-side atmospheric wash so overlapping headline stays razor sharp */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to right, ${fadeToColor} 0%, ${fadeToColor}c7 20%, ${fadeToColor}38 44%, transparent 66%)`
            }}
          />
        </div>

        {/* Hero Text Content resting cleanly over the faded image */}
        <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 pt-[36vh] sm:pt-[38vh] lg:pt-16 pb-10 sm:pb-14 lg:py-20">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="max-w-2xl space-y-6"
          >
            {/* Soft rounded top pills */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FCECEF]/95 backdrop-blur-md border border-[#F5CBD6] text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#A83A57] shadow-2xs">
                <Sparkles size={13} className="text-[#F6841F]" />
                <span>{cohortName}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-stone-200/80 text-[11px] font-bold text-[#13261E] shadow-2xs">
                <Calendar size={12} className="text-[#194B35]" />
                <span>
                  {durationWeeks} Weeks · {startDateLabel}
                </span>
              </span>
            </div>

            {/* Wrapped-style Bold Display Hero Heading */}
            <h1 className="text-[2.55rem] sm:text-6xl lg:text-[4.35rem] font-black tracking-tight leading-[1.01] text-[#13261E]">
              Make 2027 the year you{' '}
              <span className="font-serif-cormorant italic font-semibold text-[#D45A1A] text-[1.08em] leading-none">
                StartRight
              </span>
              <span className="text-[#F6841F]">.</span>
            </h1>

            {description ? (
              <p className="text-[15px] sm:text-lg lg:text-[19px] text-[#453F3C] max-w-xl leading-relaxed font-medium">
                {description}
              </p>
            ) : (
              <p className="text-[15px] sm:text-lg lg:text-[19px] text-[#453F3C] max-w-xl leading-relaxed font-medium">
                An <strong className="font-extrabold text-[#13261E]">8-week Registered Dietitian-led cohort</strong>{' '}
                for people who are done starting over every Monday—with weekly check-ins, live
                coaching calls, and dedicated{' '}
                <strong className="font-extrabold text-[#194B35]">Weight Loss</strong> &amp;{' '}
                <strong className="font-extrabold text-[#A83A57]">Weight Gain</strong> WhatsApp
                communities.
              </p>
            )}

            {/* Bold Pill CTAs */}
            <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <button
                type="button"
                onClick={onPrimaryClick}
                className="px-8 py-4 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white font-extrabold text-sm sm:text-[15px] tracking-wide shadow-[0_14px_34px_rgba(246,132,31,0.34)] hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2.5 cursor-pointer border-none"
              >
                <span>{ctaText}</span>
                <ArrowRight size={17} />
              </button>

              <button
                type="button"
                onClick={onSecondaryClick}
                className="px-7 py-4 rounded-full bg-white/90 hover:bg-white backdrop-blur-md border border-stone-200/90 text-[#13261E] font-bold text-sm sm:text-[15px] transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-2xs"
              >
                <span>{secondaryLabel}</span>
              </button>
            </div>

            {/* Quick Trust Reassurance Pills */}
            {showTrustPills && (
              <div className="pt-1 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-[#57504C]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#EAF5EE] text-[#194B35] inline-flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>Led by Nana Ama Dwamena, RD</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 h-5 rounded-full bg-[#FCECEF] text-[#B84462] inline-flex items-center justify-center">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>Instant WhatsApp group after payment</span>
                </span>
              </div>
            )}
          </motion.div>

          {/* Desktop Floating Credential Badge on right bottom over faded lab coat */}
          <div className="hidden lg:flex items-center gap-3 absolute right-8 bottom-12 px-4 py-3 rounded-full bg-white/88 backdrop-blur-xl border border-white shadow-[0_12px_36px_rgba(19,38,30,0.1)]">
            <div className="w-10 h-10 rounded-full bg-[#EAF5EE] text-[#194B35] flex items-center justify-center shrink-0">
              <Award size={19} />
            </div>
            <div className="pr-2 leading-tight">
              <p className="text-xs font-extrabold text-[#13261E]">Nana Ama Dwamena, RD</p>
              <p className="text-[11px] font-semibold text-[#6E6560]">
                Registered Dietitian · {clientCount}+ Clients Helped
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SOFT-ROUNDED TRUST METRICS STRIP */}
      {showMetricsStrip && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-10 sm:pb-14">
          <motion.section
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
            aria-label="Program highlights"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5"
          >
            {[
              {
                stat: `${clientCount}+`,
                label: 'Clients Coached',
                sub: 'Proven DietWithDee method',
                bg: 'bg-[#EEF7F1]',
                accent: 'text-[#194B35]',
                icon: Users
              },
              {
                stat: `${durationWeeks} Wks`,
                label: 'Live Accountability',
                sub: 'Weekly check-ins + calls',
                bg: 'bg-[#FDF0F3]',
                accent: 'text-[#B84462]',
                icon: Calendar
              },
              {
                stat: '2 Groups',
                label: 'Goal-Matched',
                sub: 'Weight Loss or Weight Gain',
                bg: 'bg-[#FFF2E8]',
                accent: 'text-[#D45A1A]',
                icon: MessageCircle
              },
              {
                stat: `GH₵ ${priceFormatted}`,
                strikeStat: compareAtPriceFormatted ? `GH₵ ${compareAtPriceFormatted}` : '',
                label: 'Early Bird Rate',
                sub: 'Save GH₵ 300 · Full 8-week cohort',
                bg: 'bg-[#FDF6E6]',
                accent: 'text-[#9A6314]',
                icon: Sparkles
              }
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="bg-white rounded-[28px] border border-stone-200/75 p-5 sm:p-6 shadow-[0_10px_30px_-18px_rgba(19,38,30,0.12)] flex flex-col justify-between gap-3"
                >
                  <div
                    className={`w-11 h-11 rounded-full ${item.bg} ${item.accent} flex items-center justify-center`}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-1">
                      <span
                        className={`text-2xl sm:text-3xl font-black tracking-tight leading-none ${item.accent}`}
                      >
                        {item.stat}
                      </span>
                      {item.strikeStat && (
                        <span className="text-xs sm:text-sm font-bold text-stone-400 line-through">
                          {item.strikeStat}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-extrabold text-[#13261E] mt-1.5">
                      {item.label}
                    </p>
                    <p className="text-[11px] sm:text-xs font-medium text-[#6E6560] mt-0.5">
                      {item.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </motion.section>
        </div>
      )}
    </div>
  );
};

export default StartRightHero;
