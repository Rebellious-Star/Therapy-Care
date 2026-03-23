import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Heart, ArrowRight } from 'lucide-react';
import { ThreeParticleScene } from '@/components/canvas/ThreeScene';

export default function IntroPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: 'var(--sage-bg)' }}>
      <div className="canvas-container">
        <ThreeParticleScene variant="intro" />
      </div>

      <div className="canvas-overlay min-h-screen flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.3 }}
          className="text-center max-w-2xl"
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.6, delay: 0.5, type: 'spring' }}
            className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-8"
            style={{ background: 'rgba(42,79,79,0.1)' }}
          >
            <Heart className="w-8 h-8" style={{ color: 'var(--sage-primary)' }} />
          </motion.div>

          <h1
            className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-tight mb-6"
            style={{ color: 'var(--sage-text)' }}
            data-testid="intro-title"
          >
            Therapy <span style={{ color: 'var(--sage-primary)' }}>&</span> Care
          </h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.8 }}
            className="text-base md:text-lg mb-10 max-w-md mx-auto"
            style={{ color: 'var(--sage-text-secondary)' }}
          >
            Your safe space for mental wellness. Connect with expert therapists and begin your healing journey.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.2, duration: 0.6 }}
          >
            <Button
              data-testid="enter-app-btn"
              onClick={() => navigate('/select-role')}
              className="rounded-full px-8 py-6 text-base font-medium gap-2"
              style={{ background: 'var(--sage-primary)', color: '#fff' }}
            >
              Begin Your Journey <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={{ delay: 2, duration: 1 }}
          className="absolute bottom-8 text-xs tracking-widest uppercase"
          style={{ color: 'var(--sage-text-secondary)' }}
        >
          Scroll into serenity
        </motion.p>
      </div>
    </div>
  );
}
