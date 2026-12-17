import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calendar, MessageCircle, Sparkles, X } from 'lucide-react';
import startRightHeroImg from '../assets/startright/StartRight1.jpg';

const StartRightPopup = ({ isOpen, onClose, onOpenStartRight }) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#13261E]/60 backdrop-blur-sm font-montserrat"
          role="dialog"
          aria-modal="true"
          aria-labelledby="startright-popup-title"
        >
          <div className="absolute inset-0" onClick={onClose} />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 18 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="relative z-10 w-full max-w-md rounded-[32px] bg-[#FAF6F4] border border-white/80 shadow-[0_30px_90px_-20px_rgba(19,38,30,0.45)] overflow-hidden"
          >
            {/* Fading Studio Hero Image Header */}
            <div className="relative h-52 sm:h-56 overflow-hidden bg-[#ECE4DF]">
              <img
                src={startRightHeroImg}
                alt="Registered Dietitian Nana Ama Dwamena — StartRight 2027 Cohort"
                className="w-full h-full object-cover object-[50%_38%] scale-[1.16] origin-[50%_40%]"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(to top, #FAF6F4 0%, rgba(250,246,244,0.86) 24%, rgba(250,246,244,0.18) 54%, transparent 80%)'
                }}
              />

              {/* Top Eyebrow Badge */}
              <div className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FCECEF]/95 backdrop-blur-md border border-[#F5CBD6] text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#A83A57] shadow-2xs">
                <Sparkles size={11} className="text-[#F6841F]" />
                <span>StartRight 2027</span>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close StartRight 2027 announcement"
                className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/85 hover:bg-white backdrop-blur-md text-[#13261E] flex items-center justify-center shadow-sm transition-colors cursor-pointer border-none"
              >
                <X size={16} />
              </button>
            </div>

            {/* Persuasive Body Resting Over the Fade */}
            <div className="relative z-10 px-6 sm:px-7 pb-6 sm:pb-7 -mt-6 space-y-4">
              <h2
                id="startright-popup-title"
                className="text-2xl sm:text-[1.85rem] font-black tracking-tight leading-[1.06] text-[#13261E]"
              >
                2027 should be{' '}
                <span className="font-serif-cormorant italic font-semibold text-[#D45A1A] text-[1.08em]">
                  your
                </span>{' '}
                year. StartRight.
              </h2>

              <p className="text-xs sm:text-sm text-[#57504C] font-medium leading-relaxed">
                Stop restarting every Monday. Join Registered Dietitian Nana Ama Dwamena&apos;s{' '}
                <strong className="font-extrabold text-[#13261E]">8-week New Year&apos;s cohort</strong>{' '}
                with weekly check-ins, live coaching calls, and dedicated{' '}
                <strong className="font-extrabold text-[#194B35]">Weight Loss</strong> &amp;{' '}
                <strong className="font-extrabold text-[#A83A57]">Weight Gain</strong> WhatsApp
                groups.
              </p>

              {/* Soft Rounded Quick Facts */}
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#EAF5EE] text-[#194B35]">
                  <Calendar size={12} />
                  <span>8 Weeks</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FCECEF] text-[#A83A57]">
                  <MessageCircle size={12} />
                  <span>2 Goal Groups</span>
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FDF5E4] text-[#9A6314]">
                  <span className="line-through opacity-60">GH₵ 1,500</span>
                  <span className="font-extrabold">GH₵ 1,200 Early Bird</span>
                </span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  onClick={onOpenStartRight}
                  className="w-full py-3.5 px-6 rounded-full bg-[#F6841F] hover:bg-[#e17211] text-white font-extrabold text-xs sm:text-sm tracking-wide transition-all shadow-[0_12px_30px_rgba(246,132,31,0.32)] hover:-translate-y-0.5 inline-flex items-center justify-center gap-2 cursor-pointer border-none"
                >
                  <span>Reserve My StartRight Spot</span>
                  <ArrowRight size={15} />
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 px-5 rounded-full bg-white hover:bg-stone-50 border border-stone-200/80 text-[#6E6560] hover:text-[#13261E] font-bold text-xs transition-colors cursor-pointer"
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

export default StartRightPopup;
