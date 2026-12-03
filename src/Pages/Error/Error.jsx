import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Home,
  Sparkles,
  User,
  UtensilsCrossed
} from 'lucide-react';
import { useWebHaptics } from 'web-haptics/react';
import SEO from '../../Components/SEO';

const QUICK_ROUTES = [
  {
    to: '/',
    title: 'Home',
    subtitle: 'Return to the main page',
    icon: Home,
    accent: 'text-emerald-800 bg-emerald-50 border-emerald-200/70'
  },
  {
    to: '/contactUs',
    title: 'Book a Session',
    subtitle: '1-on-1 clinical consultation',
    icon: Calendar,
    accent: 'text-[#e07312] bg-orange-50 border-orange-200/80'
  },
  {
    to: '/plans',
    title: 'Diet Plans',
    subtitle: 'Tailored Ghanaian meal guides',
    icon: Sparkles,
    accent: 'text-emerald-800 bg-emerald-50 border-emerald-200/70'
  },
  {
    to: '/knowYourBody',
    title: 'Know Your Body',
    subtitle: 'Quick BMI & calorie check',
    icon: Activity,
    accent: 'text-[#e07312] bg-orange-50 border-orange-200/80'
  }
];

function Error() {
  const location = useLocation();
  const navigate = useNavigate();
  const { trigger } = useWebHaptics();

  const missingPath = location?.pathname || '/';

  return (
    <>
      <SEO
        title="Page Not Found (404)"
        description="The page you are looking for could not be found on DietWithDee. Explore our consultations, meal plans, blog, or KnowYourBody check."
        noindex
      />

      <div className="min-h-[82vh] bg-[#FAF8F5] text-stone-900 font-montserrat pt-[96px] sm:pt-32 pb-20 px-4 sm:px-6 flex items-center justify-center selection:bg-[#F6841F] selection:text-white">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 220, damping: 22 }}
          className="w-full max-w-3xl bg-white rounded-3xl border border-stone-200/90 shadow-2xs p-6 sm:p-10 space-y-8"
        >
          {/* Top Empty-Plate 404 Motif */}
          <div className="text-center space-y-4">
            <div className="relative inline-flex items-center justify-center">
              <div className="w-20 h-20 rounded-full border-2 border-dashed border-stone-300 bg-[#FAF8F5] flex items-center justify-center">
                <UtensilsCrossed size={28} className="text-stone-400" strokeWidth={1.6} />
              </div>
              <span className="absolute -bottom-2 px-3 py-0.5 rounded-full text-[11px] font-bold tracking-[0.16em] uppercase bg-emerald-50 text-emerald-800 border border-emerald-200/80 shadow-2xs">
                404
              </span>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-800">
                Off The Menu
              </p>
              <h1 className="text-3xl sm:text-5xl font-serif-cormorant font-normal text-stone-900 tracking-tight leading-[1.08]">
                This page isn&apos;t on the meal plan.
              </h1>
              <p className="text-sm sm:text-base text-stone-600 max-w-xl mx-auto leading-relaxed">
                We couldn&apos;t find{' '}
                <code className="px-2 py-0.5 rounded-md bg-stone-100 border border-stone-200 text-stone-800 text-xs sm:text-sm font-mono break-all">
                  {missingPath}
                </code>
                . It may have moved, been renamed, or never existed.
              </p>
              <div className="w-14 h-0.5 bg-[#F6841F] mx-auto rounded-full pt-0.5" />
            </div>
          </div>

          {/* Intentional Destination Grid */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500 text-center">
              Get Back on Track
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {QUICK_ROUTES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => trigger('nudge')}
                    className="group flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#FAF8F5]/75 hover:bg-[#FAF8F5] border border-stone-200/80 hover:border-stone-300 transition-all"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.accent}`}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold text-stone-900 group-hover:text-emerald-800 transition-colors truncate">
                          {item.title}
                        </h2>
                        <p className="text-xs text-stone-500 truncate mt-0.5">{item.subtitle}</p>
                      </div>
                    </div>
                    <ArrowRight
                      size={15}
                      className="text-stone-400 group-hover:text-stone-900 group-hover:translate-x-0.5 transition-all shrink-0"
                    />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-4 border-t border-stone-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                trigger('nudge');
                if (window.history.length > 1) navigate(-1);
                else navigate('/');
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-white hover:bg-stone-50 border border-stone-200/90 hover:border-stone-300 text-stone-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowLeft size={15} />
              <span>Go Back</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-stone-600">
              <Link
                to="/blog"
                onClick={() => trigger('nudge')}
                className="inline-flex items-center gap-1.5 hover:text-emerald-800 transition-colors"
              >
                <BookOpen size={14} />
                <span>Read Blog</span>
              </Link>
              <span className="text-stone-300">·</span>
              <Link
                to="/my-journey"
                onClick={() => trigger('nudge')}
                className="inline-flex items-center gap-1.5 hover:text-emerald-800 transition-colors"
              >
                <User size={14} />
                <span>My Journey</span>
              </Link>
              <span className="text-stone-300">·</span>
              <Link
                to="/wrapped"
                onClick={() => trigger('nudge')}
                className="inline-flex items-center gap-1.5 text-[#e07312] hover:text-[#b85a08] transition-colors"
              >
                <Sparkles size={14} />
                <span>2026 Wrapped</span>
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </>
  );
}

export default Error;
