import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import logo from '../assets/LOGO.webp';

const WrappedPopup = ({ isOpen, onClose, onOpenWrapped }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="wrapped-popup-title"
        >
          <div className="absolute inset-0" onClick={onClose} />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 18 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="relative z-10 w-full max-w-md rounded-3xl border border-white/20 p-6 sm:p-8 text-white shadow-2xl overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 20% 10%, rgba(74,58,156,0.58), transparent 48%), radial-gradient(circle at 85% 90%, rgba(246,132,31,0.42), transparent 52%), linear-gradient(155deg, #0d1d15 0%, #090813 60%, #143A28 100%)'
            }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close 2026 Wrapped announcement"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer border-none"
            >
              <X size={16} />
            </button>

            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-[10px] font-bold uppercase tracking-[0.2em] text-[#d6f2ef]">
                <Sparkles size={12} className="text-[#F6841F]" />
                <span>2026 Wrapped</span>
              </div>

              <div className="flex items-center gap-3">
                <img
                  src={logo}
                  alt="DietWithDee"
                  className="w-11 h-11 rounded-2xl object-contain bg-white p-1.5 shrink-0 shadow-md"
                />
                <h2
                  id="wrapped-popup-title"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight"
                >
                  Your 2026{' '}
                  <span className="font-serif-cormorant italic font-semibold text-[#f2d48c]">
                    DietWithDee
                  </span>{' '}
                  Wrapped is here.
                </h2>
              </div>

              <p className="text-sm text-white/85 leading-relaxed">
                From consultations and meal guides to late-night nutrition reads—take a quick peek
                at everything you’ve been up to with us so far this year.
              </p>

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={onOpenWrapped}
                  className="w-full py-3.5 px-6 rounded-full bg-[#F6841F] hover:bg-[#e07312] text-white font-bold text-xs sm:text-sm tracking-wide uppercase transition-all shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer border-none"
                >
                  <span>See My 2026 Wrapped</span>
                  <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white/80 hover:text-white font-semibold text-xs transition-colors cursor-pointer"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default WrappedPopup;
