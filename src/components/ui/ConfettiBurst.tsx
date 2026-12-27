import type { CSSProperties } from 'react';

const PIECES = [
  { left: '8%', tx: '-26px', rot: '260deg', dur: '1.35s', delay: '0s', bg: '#E06848', emoji: '' },
  { left: '16%', tx: '22px', rot: '-320deg', dur: '1.5s', delay: '0.05s', bg: '#DF9B2C', emoji: '✨' },
  { left: '26%', tx: '-18px', rot: '380deg', dur: '1.3s', delay: '0.08s', bg: '#D25D74', emoji: '' },
  { left: '36%', tx: '30px', rot: '-240deg', dur: '1.6s', delay: '0.02s', bg: '#4E907F', emoji: '💛' },
  { left: '46%', tx: '-20px', rot: '310deg', dur: '1.4s', delay: '0.06s', bg: '#E06848', emoji: '' },
  { left: '54%', tx: '24px', rot: '-290deg', dur: '1.55s', delay: '0.04s', bg: '#D25D74', emoji: '🎉' },
  { left: '64%', tx: '-28px', rot: '340deg', dur: '1.45s', delay: '0.09s', bg: '#DF9B2C', emoji: '' },
  { left: '74%', tx: '18px', rot: '-360deg', dur: '1.35s', delay: '0.03s', bg: '#4E907F', emoji: '' },
  { left: '84%', tx: '-16px', rot: '280deg', dur: '1.5s', delay: '0.07s', bg: '#E06848', emoji: '✨' },
  { left: '92%', tx: '14px', rot: '-310deg', dur: '1.4s', delay: '0.01s', bg: '#D25D74', emoji: '' },
  { left: '22%', tx: '28px', rot: '420deg', dur: '1.65s', delay: '0.12s', bg: '#4682B4', emoji: '' },
  { left: '60%', tx: '-32px', rot: '-400deg', dur: '1.6s', delay: '0.1s', bg: '#DF9B2C', emoji: '' },
];

interface ConfettiBurstProps {
  active: boolean;
}

export function ConfettiBurst({ active }: ConfettiBurstProps) {
  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-x-0 top-12 h-[300px] pointer-events-none z-[70] overflow-hidden max-w-[560px] mx-auto"
    >
      {PIECES.map((p, i) => {
        const style: CSSProperties & Record<string, string> = {
          left: p.left,
          '--tx': p.tx,
          '--rot': p.rot,
          '--dur': p.dur,
          '--delay': p.delay,
        };
        if (p.emoji) {
          return (
            <span
              key={i}
              style={style}
              className="absolute top-0 text-[18px] animate-nexo-confetti"
            >
              {p.emoji}
            </span>
          );
        }
        return (
          <span
            key={i}
            style={{ ...style, backgroundColor: p.bg }}
            className="absolute top-0 w-2.5 h-3.5 rounded-[3px] animate-nexo-confetti"
          />
        );
      })}
    </div>
  );
}
