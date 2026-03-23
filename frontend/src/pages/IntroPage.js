import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Heart, ArrowRight, SkipForward } from 'lucide-react';
import { AtomIntroScene } from '@/components/canvas/ThreeScene';

export default function IntroPage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState('idle'); // idle, expanding, revealed, skipped
  const [showContent, setShowContent] = useState(false);

  const handleAtomClick = useCallback(() => {
    if (phase !== 'idle') return;
    setPhase('expanding');
    setTimeout(() => {
      setShowContent(true);
      setPhase('revealed');
    }, 2200);
  }, [phase]);

  const handleSkip = useCallback(() => {
    setPhase('skipped');
    setShowContent(true);
  }, []);

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Three.js Atom Scene */}
      <div className="fixed inset-0 z-0">
        <AtomIntroScene
          phase={phase}
          onAtomClick={handleAtomClick}
        />
      </div>

      {/* Skip Intro Button - always visible until content shown */}
      <AnimatePresence>
        {!showContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 1 }}
            className="fixed top-6 right-6 z-30"
          >
            <Button
              data-testid="skip-intro-btn"
              variant="ghost"
              onClick={handleSkip}
              className="rounded-full gap-2 text-xs tracking-wider uppercase"
              style={{ color: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.15)', border: '1px solid' }}
            >
              Skip Intro <SkipForward className="w-3 h-3" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Click prompt - shown during idle phase */}
      <AnimatePresence>
        {phase === 'idle' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 3, duration: 1 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 text-center"
          >
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            >
              <div className="w-12 h-12 rounded-full mx-auto mb-3 flex items-center justify-center animate-pulse-glow"
                style={{ background: 'rgba(42,79,79,0.3)', border: '1px solid rgba(141,163,153,0.3)' }}>
                <div className="w-3 h-3 rounded-full" style={{ background: '#8DA399' }} />
              </div>
            </motion.div>
            <p className="text-xs tracking-[0.3em] uppercase" style={{ color: 'rgba(255,255,255,0.5)' }}>
              Click the atom
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content - revealed after atom click or skip */}
      <AnimatePresence>
        {showContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.2 }}
            className="canvas-overlay min-h-screen flex flex-col items-center justify-center px-6 relative z-10"
          >
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="text-center max-w-3xl"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.8, delay: 0.5, type: 'spring', stiffness: 100 }}
                className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-10"
                style={{ background: 'rgba(42,79,79,0.08)', backdropFilter: 'blur(10px)', border: '1px solid rgba(42,79,79,0.1)' }}
              >
                <Heart className="w-9 h-9" style={{ color: 'var(--sage-primary)' }} />
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, duration: 0.8 }}
                className="font-display text-5xl sm:text-6xl lg:text-7xl font-light tracking-tight mb-6"
                style={{ color: 'var(--sage-text)' }}
                data-testid="intro-title"
              >
                Therapy <span className="italic" style={{ color: 'var(--sage-primary)' }}>&</span> Care
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1, duration: 0.8 }}
                className="text-base md:text-lg mb-12 max-w-lg mx-auto leading-relaxed"
                style={{ color: 'var(--sage-text-secondary)' }}
              >
                Your safe space for mental wellness. Connect with expert therapists and begin your healing journey today.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5, duration: 0.6 }}
                className="flex flex-col sm:flex-row gap-4 items-center justify-center"
              >
                <Button
                  data-testid="enter-app-btn"
                  onClick={() => navigate('/select-role')}
                  className="rounded-full px-10 py-7 text-base font-medium gap-3 shadow-lg"
                  style={{ background: 'var(--sage-primary)', color: '#fff' }}
                >
                  Begin Your Journey <ArrowRight className="w-5 h-5" />
                </Button>
              </motion.div>

              {/* Decorative elements */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.15 }}
                transition={{ delay: 2, duration: 2 }}
                className="absolute -bottom-20 left-1/2 -translate-x-1/2 w-96 h-96 rounded-full"
                style={{ background: 'radial-gradient(circle, var(--sage-primary) 0%, transparent 70%)' }}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              transition={{ delay: 2.5, duration: 1 }}
              className="absolute bottom-8 flex flex-col items-center gap-2"
            >
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-5 h-8 rounded-full border-2 flex items-start justify-center pt-1"
                style={{ borderColor: 'var(--sage-text-secondary)' }}
              >
                <div className="w-1 h-2 rounded-full" style={{ background: 'var(--sage-text-secondary)' }} />
              </motion.div>
              <p className="text-[10px] tracking-[0.3em] uppercase" style={{ color: 'var(--sage-text-secondary)' }}>
                Scroll into serenity
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
