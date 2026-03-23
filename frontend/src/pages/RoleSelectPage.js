import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Stethoscope, Building2, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ThreeParticleScene } from '@/components/canvas/ThreeScene';

const roles = [
  {
    id: 'patient',
    title: 'Patient',
    desc: 'Book consultations, manage health records, and connect with therapists',
    icon: User,
    path: '/patient/auth',
    color: '#2A4F4F',
    bg: 'rgba(42,79,79,0.06)',
  },
  {
    id: 'doctor',
    title: 'Doctor / Therapist',
    desc: 'Manage appointments, create reports, and help patients on their journey',
    icon: Stethoscope,
    path: '/doctor/auth',
    color: '#8DA399',
    bg: 'rgba(141,163,153,0.08)',
  },
  {
    id: 'healthcare',
    title: 'Healthcare Provider',
    desc: 'Institutional access for healthcare organizations',
    icon: Building2,
    path: null,
    color: '#E6B8A2',
    bg: 'rgba(230,184,162,0.1)',
  },
];

export default function RoleSelectPage() {
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen overflow-hidden" style={{ background: 'var(--sage-bg)' }}>
      <div className="canvas-container">
        <ThreeParticleScene variant="role" />
      </div>

      <div className="canvas-overlay min-h-screen flex flex-col items-center justify-center px-6 py-12">
        <Button
          data-testid="back-to-intro-btn"
          variant="ghost"
          onClick={() => navigate('/')}
          className="absolute top-6 left-6 gap-2"
          style={{ color: 'var(--sage-text-secondary)' }}
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h1
            className="font-display text-3xl sm:text-4xl lg:text-5xl font-light mb-4"
            style={{ color: 'var(--sage-text)' }}
            data-testid="role-select-title"
          >
            How would you like to <span style={{ color: 'var(--sage-primary)' }}>continue?</span>
          </h1>
          <p className="text-sm md:text-base" style={{ color: 'var(--sage-text-secondary)' }}>
            Select your role to get started
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl w-full">
          {roles.map((role, i) => (
            <motion.div
              key={role.id}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + i * 0.15 }}
              data-testid={`role-card-${role.id}`}
              className="role-card glass rounded-2xl p-8 text-center cursor-pointer"
              onClick={() => {
                if (role.path) {
                  navigate(role.path);
                } else {
                  toast.info('Healthcare Provider access is an upcoming feature. Stay tuned!');
                }
              }}
            >
              <div
                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-6"
                style={{ background: role.bg }}
              >
                <role.icon className="w-7 h-7" style={{ color: role.color }} />
              </div>
              <h3 className="font-display text-xl font-semibold mb-3" style={{ color: 'var(--sage-text)' }}>
                {role.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--sage-text-secondary)' }}>
                {role.desc}
              </p>
              {role.id === 'healthcare' && (
                <span
                  className="inline-block mt-4 text-xs px-3 py-1 rounded-full font-medium"
                  style={{ background: 'rgba(230,184,162,0.2)', color: '#B8886E' }}
                >
                  Coming Soon
                </span>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
