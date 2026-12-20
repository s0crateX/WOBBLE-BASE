import './sheets.css';
import React, { useState } from 'react';
import { X } from 'lucide-react';

/* ---------- Playful Floating Pastel Bubbles Backdrop ---------- */
const bubbleSpecs = [
  { left: '8%', size: 48, color: '#ff4fa3', duration: '24s', delay: '-4s' },
  { left: '26%', size: 62, color: '#2fa8ff', duration: '29s', delay: '-14s' },
  { left: '54%', size: 52, color: '#3ddc97', duration: '26s', delay: '-18s' },
  { left: '76%', size: 66, color: '#ffd23f', duration: '32s', delay: '-9s' },
  { left: '91%', size: 42, color: '#ff4fa3', duration: '22s', delay: '-6s' },
];

export function FloatingBubbles() {
  return (
    <div className="wb-bubbles" aria-hidden="true">
      {bubbleSpecs.map((b, idx) => (
        <span
          key={idx}
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            background: b.color,
            animationDuration: b.duration,
            animationDelay: b.delay,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Cute Wobble Mascot SVG ---------- */
export function WobbleMascot({
  size = 48,
  mood = 'happy',
  bob = true,
}: {
  size?: number;
  mood?: 'happy' | 'cheer';
  bob?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={bob ? 'wb-mascot wb-mascot-bob' : 'wb-mascot'}
      aria-hidden="true"
    >
      <path
        d="M50 8C75 8 92 28 90 54 88 78 70 92 50 92 28 92 10 78 10 54 8 28 25 8 50 8Z"
        fill="#FFD23F"
        stroke="#241C47"
        strokeWidth="5"
      />
      <ellipse className="wb-mascot-eye" cx="36" cy="46" rx="6" ry="8" fill="#241C47" />
      <ellipse className="wb-mascot-eye" cx="64" cy="46" rx="6" ry="8" fill="#241C47" />
      <circle cx="38" cy="43" r="2" fill="#FFFFFF" />
      <circle cx="66" cy="43" r="2" fill="#FFFFFF" />
      <path
        d={mood === 'cheer' ? 'M35 61 Q50 79 65 61' : 'M38 64 Q50 75 62 64'}
        fill="none"
        stroke="#241C47"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="24" cy="60" r="6.5" fill="#FF4FA3" opacity="0.65" />
      <circle cx="76" cy="60" r="6.5" fill="#FF4FA3" opacity="0.65" />
    </svg>
  );
}

/* ---------- Friendly Wobble Mascot Toast ---------- */
export const WobbleCompanion: React.FC<{ message: string | null }> = ({ message }) => {
  if (!message) return null;
  return (
    <div
      className="fixed right-3 bottom-5 z-30 hidden lg:flex items-end gap-2 pointer-events-none animate-wb-pop"
      aria-live="polite"
    >
      <div className="bg-white border-2 border-[#241c47] shadow-[0_3px_0_#241c47] rounded-2xl px-3.5 py-2 text-xs font-extrabold text-[#241C47] max-w-[205px]">
        {message}
      </div>
      <WobbleMascot size={36} mood="cheer" bob={false} />
    </div>
  );
};

const colors = ['#FF4FA3', '#FFD23F', '#2FA8FF', '#22C58B', '#7C5CFF'];
export function ConfettiBurst({ burstKey }: { burstKey: number }) {
  const [finished, setFinished] = useState(0);
  React.useEffect(() => {
    if (!burstKey) return;
    const timer = window.setTimeout(() => setFinished(burstKey), 1650);
    return () => window.clearTimeout(timer);
  }, [burstKey]);
  if (!burstKey || finished === burstKey) return null;
  return (
    <div key={burstKey} className="wb-burst" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => {
        const side = i % 2 === 0 ? 1 : -1;
        return (
          <span
            key={i}
            style={
              {
                left: side === 1 ? '0%' : '100%',
                backgroundColor: colors[i % colors.length],
                borderRadius: i % 4 === 0 ? '50%' : '2px',
                '--travel': side * (5 + ((i * 11) % 41)) + 'vw',
                '--rise': -(10 + ((i * 17) % 37)) + 'svh',
                '--turn': side * (260 + i * 13) + 'deg',
                animationDelay: ((i * 43) % 190) + 'ms',
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/* ---------- Mobile Slide-Up Bottom Sheet / Desktop Modal ---------- */
export const BottomSheet: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, title, subtitle, onClose, children }) => {
  const ref = React.useRef<HTMLDialogElement>(null);
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="tool-sheet"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet-panel">
        <div className="sheet-heading">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label={'Close ' + title}>
            <X size={18} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
};
