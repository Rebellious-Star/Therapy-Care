import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ThreeParticleScene } from '@/components/canvas/ThreeScene';
import { Button } from '@/components/ui/button';
import { ArrowLeft, X } from 'lucide-react';

// ---- Memory Match Game ----
const EMOJIS = ['🌸','🌺','🦋','🌈','🍰','🎀','🧸','⭐'];
function MemoryGame() {
  const [cards, setCards] = useState([]);
  const [flipped, setFlipped] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    const shuffled = [...EMOJIS, ...EMOJIS].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji, flipped: false }));
    setCards(shuffled); setFlipped([]); setMatched([]); setMoves(0);
  }, []);

  const handleClick = (id) => {
    if (flipped.length === 2 || flipped.includes(id) || matched.includes(cards[id]?.emoji)) return;
    const next = [...flipped, id];
    setFlipped(next);
    if (next.length === 2) {
      setMoves(m => m + 1);
      if (cards[next[0]].emoji === cards[next[1]].emoji) {
        setMatched(m => [...m, cards[next[0]].emoji]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 800);
      }
    }
  };

  const reset = () => {
    const shuffled = [...EMOJIS, ...EMOJIS].sort(() => Math.random() - 0.5).map((emoji, i) => ({ id: i, emoji }));
    setCards(shuffled); setFlipped([]); setMatched([]); setMoves(0);
  };

  return (
    <div className="text-center">
      <p className="font-comfort text-lg mb-2" style={{ color: 'var(--comfort-text)' }}>Memory Match</p>
      <p className="text-xs mb-4" style={{ color: 'var(--comfort-text)', opacity: 0.7 }}>Moves: {moves} {matched.length === EMOJIS.length && '| You win!'}</p>
      <div className="grid grid-cols-4 gap-2 max-w-xs mx-auto mb-4">
        {cards.map((card, i) => {
          const isFlipped = flipped.includes(i) || matched.includes(card.emoji);
          return (
            <button key={i} onClick={() => handleClick(i)} data-testid={`memory-card-${i}`}
              className="w-16 h-16 rounded-xl text-2xl flex items-center justify-center transition-all duration-300"
              style={{
                background: isFlipped ? 'rgba(255,255,255,0.8)' : 'var(--comfort-primary)',
                transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                boxShadow: '0 2px 10px rgba(106,90,205,0.1)',
              }}>
              {isFlipped ? card.emoji : '?'}
            </button>
          );
        })}
      </div>
      {matched.length === EMOJIS.length && (
        <Button onClick={reset} className="rounded-full font-comfort" style={{ background: 'var(--comfort-text)', color: '#fff' }}>Play Again</Button>
      )}
    </div>
  );
}

// ---- Breathing Exercise ----
function BreathingGame() {
  const [phase, setPhase] = useState('idle');
  const [count, setCount] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (phase === 'idle') return;
    const cycle = ['breathe-in', 'hold', 'breathe-out', 'hold-out'];
    const durations = [4000, 4000, 4000, 2000];
    let idx = cycle.indexOf(phase);
    const timer = setTimeout(() => {
      const next = (idx + 1) % cycle.length;
      setPhase(cycle[next]);
      if (next === 0) setRound(r => r + 1);
    }, durations[idx]);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'idle') return;
    const dur = phase === 'breathe-in' ? 4 : phase === 'hold' ? 4 : phase === 'breathe-out' ? 4 : 2;
    setCount(dur);
    const interval = setInterval(() => setCount(c => Math.max(0, c - 1)), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  const getScale = () => {
    if (phase === 'breathe-in') return 1.5;
    if (phase === 'hold') return 1.5;
    if (phase === 'breathe-out') return 1;
    return 1;
  };

  const getLabel = () => {
    if (phase === 'idle') return 'Start';
    if (phase === 'breathe-in') return 'Breathe In';
    if (phase === 'hold') return 'Hold';
    if (phase === 'breathe-out') return 'Breathe Out';
    return 'Rest';
  };

  return (
    <div className="text-center">
      <p className="font-comfort text-lg mb-2" style={{ color: 'var(--comfort-text)' }}>Breathing Exercise</p>
      <p className="text-xs mb-6" style={{ color: 'var(--comfort-text)', opacity: 0.7 }}>Round: {round}</p>
      <div className="flex items-center justify-center mb-6" style={{ height: 200 }}>
        <motion.div
          animate={{ scale: getScale() }}
          transition={{ duration: phase === 'breathe-in' ? 4 : phase === 'breathe-out' ? 4 : 0.3, ease: 'easeInOut' }}
          className="w-32 h-32 rounded-full flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg, var(--comfort-primary), var(--comfort-secondary))', boxShadow: '0 0 40px rgba(255,209,220,0.5)' }}>
          <div className="text-center">
            <p className="font-comfort text-sm" style={{ color: 'var(--comfort-text)' }}>{getLabel()}</p>
            {phase !== 'idle' && <p className="font-comfort text-2xl font-bold" style={{ color: 'var(--comfort-text)' }}>{count}</p>}
          </div>
        </motion.div>
      </div>
      {phase === 'idle' ? (
        <Button data-testid="start-breathing" onClick={() => setPhase('breathe-in')} className="rounded-full font-comfort" style={{ background: 'var(--comfort-text)', color: '#fff' }}>Begin</Button>
      ) : (
        <Button data-testid="stop-breathing" onClick={() => { setPhase('idle'); setRound(0); }} variant="outline" className="rounded-full font-comfort">Stop</Button>
      )}
    </div>
  );
}

// ---- Color Zen Game ----
function ColorZen() {
  const [color, setColor] = useState('#FFD1DC');
  const pastelColors = ['#FFD1DC','#E0F7FA','#FFFDD0','#DDA0DD','#B0E0E6','#FFDAB9','#E6E6FA','#F0FFF0','#FFF0F5','#F5F5DC'];

  return (
    <div className="text-center">
      <p className="font-comfort text-lg mb-2" style={{ color: 'var(--comfort-text)' }}>Color Zen</p>
      <p className="text-xs mb-4" style={{ color: 'var(--comfort-text)', opacity: 0.7 }}>Tap colors to paint the canvas</p>
      <motion.div
        animate={{ backgroundColor: color }}
        transition={{ duration: 1 }}
        className="w-48 h-48 rounded-3xl mx-auto mb-4 flex items-center justify-center"
        style={{ boxShadow: `0 0 30px ${color}40` }}>
        <span className="font-comfort text-xs" style={{ color: 'var(--comfort-text)', opacity: 0.5 }}>{color}</span>
      </motion.div>
      <div className="flex flex-wrap justify-center gap-2">
        {pastelColors.map(c => (
          <button key={c} data-testid={`color-${c}`} onClick={() => setColor(c)}
            className="w-8 h-8 rounded-full transition-transform hover:scale-125"
            style={{ background: c, boxShadow: color === c ? `0 0 10px ${c}` : 'none', border: '2px solid rgba(255,255,255,0.5)' }} />
        ))}
      </div>
    </div>
  );
}

// ---- Main Comfort Zone ----
export default function ComfortZone() {
  const navigate = useNavigate();
  const [entered, setEntered] = useState(false);
  const [activeGame, setActiveGame] = useState(null);

  const games = [
    { id: 'memory', title: 'Memory Match', desc: 'Match the pairs!', emoji: '🧠' },
    { id: 'breathing', title: 'Breathing Exercise', desc: 'Calm your mind', emoji: '🫧' },
    { id: 'colorzen', title: 'Color Zen', desc: 'Paint with pastels', emoji: '🎨' },
  ];

  return (
    <div className="comfort-zone min-h-screen relative" style={{ background: 'var(--comfort-bg)' }}>
      <div className="fixed inset-0 z-0 opacity-40">
        <ThreeParticleScene variant="comfort" />
      </div>

      <AnimatePresence>
        {!entered && (
          <motion.div key="entry" initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.5 }} transition={{ duration: 1 }}
            className="fixed inset-0 z-30 flex items-center justify-center" style={{ background: 'var(--comfort-bg)' }}>
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
              className="text-center">
              <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 2 }}
                className="text-6xl mb-6">🌸</motion.div>
              <h1 className="font-comfort text-3xl sm:text-4xl mb-3" style={{ color: 'var(--comfort-text)' }}>Comfort Zone</h1>

              <div className="relative inline-block mb-8 p-4 rounded-2xl max-w-xs" style={{ background: 'rgba(255,255,255,0.7)' }}>
                <p className="font-comfort text-sm" style={{ color: 'var(--comfort-text)' }}>
                  Welcome to your safe space! Take a break with some relaxing activities.
                </p>
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0"
                  style={{ borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderBottom: '8px solid rgba(255,255,255,0.7)' }} />
              </div>

              <Button data-testid="enter-comfort-zone" onClick={() => setEntered(true)}
                className="rounded-full px-8 py-5 font-comfort text-base"
                style={{ background: 'var(--comfort-text)', color: '#fff' }}>
                Enter Comfort Zone
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {entered && (
        <div className="relative z-10 p-6 md:p-8">
          <div className="flex items-center justify-between mb-8">
            <h1 className="font-comfort text-2xl" style={{ color: 'var(--comfort-text)' }}>Comfort Zone</h1>
            <Button data-testid="exit-comfort-zone" onClick={() => navigate('/patient/dashboard')}
              variant="outline" className="rounded-full gap-2 font-comfort"
              style={{ borderColor: 'var(--comfort-text)', color: 'var(--comfort-text)' }}>
              <X className="w-4 h-4" /> Exit
            </Button>
          </div>

          {!activeGame ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl mx-auto">
              {games.map((game, i) => (
                <motion.div key={game.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.15 }}
                  data-testid={`game-${game.id}`}
                  className="game-card rounded-2xl p-6 text-center cursor-pointer"
                  style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)' }}
                  onClick={() => setActiveGame(game.id)}>
                  <div className="text-4xl mb-3 comfort-bubble">{game.emoji}</div>
                  <p className="font-comfort font-medium" style={{ color: 'var(--comfort-text)' }}>{game.title}</p>
                  <p className="text-xs mt-1" style={{ color: 'var(--comfort-text)', opacity: 0.6 }}>{game.desc}</p>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              <Button data-testid="back-to-games" onClick={() => setActiveGame(null)}
                variant="ghost" className="mb-4 gap-2 font-comfort" style={{ color: 'var(--comfort-text)' }}>
                <ArrowLeft className="w-4 h-4" /> Back to games
              </Button>
              <div className="rounded-2xl p-6" style={{ background: 'rgba(255,255,255,0.6)', backdropFilter: 'blur(8px)' }}>
                {activeGame === 'memory' && <MemoryGame />}
                {activeGame === 'breathing' && <BreathingGame />}
                {activeGame === 'colorzen' && <ColorZen />}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
