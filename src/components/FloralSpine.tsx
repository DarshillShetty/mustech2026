import { useId, type CSSProperties } from 'react';

export type FlowerTone = 'cyan' | 'violet' | 'rose' | 'gold';

interface ToneSpec {
  petal: string;
  petalEdge: string;
  core: string;
  seed: string;
  leaf: string;
  glow: string;
}

const TONES: Record<FlowerTone, ToneSpec> = {
  cyan: {
    petal: 'rgba(165, 243, 252, 0.94)',
    petalEdge: 'rgba(14, 116, 144, 0.55)',
    core: 'rgba(250, 204, 21, 0.95)',
    seed: '#fffdf2',
    leaf: 'rgba(45, 212, 191, 0.62)',
    glow: 'rgba(34, 211, 238, 0.55)',
  },
  violet: {
    petal: 'rgba(221, 214, 254, 0.94)',
    petalEdge: 'rgba(109, 40, 217, 0.55)',
    core: 'rgba(251, 207, 232, 0.95)',
    seed: '#fff7fd',
    leaf: 'rgba(56, 189, 248, 0.55)',
    glow: 'rgba(167, 139, 250, 0.55)',
  },
  rose: {
    petal: 'rgba(254, 205, 211, 0.95)',
    petalEdge: 'rgba(190, 24, 93, 0.5)',
    core: 'rgba(253, 230, 138, 0.95)',
    seed: '#fffaf0',
    leaf: 'rgba(45, 212, 191, 0.55)',
    glow: 'rgba(244, 114, 182, 0.5)',
  },
  gold: {
    petal: 'rgba(254, 240, 199, 0.96)',
    petalEdge: 'rgba(180, 83, 9, 0.48)',
    core: 'rgba(251, 191, 36, 0.95)',
    seed: '#fffdf0',
    leaf: 'rgba(74, 222, 128, 0.5)',
    glow: 'rgba(251, 191, 36, 0.48)',
  },
};

export const FLOWER_TONE_CYCLE: FlowerTone[] = ['cyan', 'violet', 'rose', 'gold'];

interface SpineFlowerProps {
  size?: number;
  tone?: FlowerTone;
  active?: boolean;
  withLeaves?: boolean;
  swayDelay?: number;
  className?: string;
  style?: CSSProperties;
}

/**
 * A single glassy blossom used along the central floral spine and as the
 * interactive node for each event. Gradients are defined per-instance so the
 * blooms stay crisp at any size.
 */
export function SpineFlower({
  size = 40,
  tone = 'cyan',
  active = false,
  withLeaves = false,
  swayDelay = 0,
  className = '',
  style,
}: SpineFlowerProps) {
  const spec = TONES[tone];
  const uid = useId().replace(/:/g, '');

  return (
    <span
      className={`spine-flower-wrap ${active ? 'is-active' : ''} ${className}`}
      style={style}
      aria-hidden="true"
    >
      <span
        className="spine-flower-sway"
        style={{ animationDelay: `${swayDelay}s` }}
      >
        <svg
          viewBox="-40 -40 80 80"
          width={size}
          height={size}
          className="spine-flower"
          role="presentation"
          focusable="false"
        >
          <defs>
            <radialGradient id={`petal-${uid}`} cx="50%" cy="74%" r="70%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
              <stop offset="44%" stopColor={spec.petal} />
              <stop offset="100%" stopColor={spec.petalEdge} />
            </radialGradient>
            <radialGradient id={`core-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={spec.core} stopOpacity="1" />
              <stop offset="55%" stopColor={spec.core} stopOpacity="0.85" />
              <stop offset="100%" stopColor={spec.core} stopOpacity="0" />
            </radialGradient>
          </defs>

          {withLeaves && (
            <g className="spine-flower-leaves">
              <ellipse
                cx="-12"
                cy="22"
                rx="4.2"
                ry="10.5"
                transform="rotate(-42 -12 22)"
                fill={spec.leaf}
              />
              <ellipse
                cx="12"
                cy="22"
                rx="4.2"
                ry="10.5"
                transform="rotate(42 12 22)"
                fill={spec.leaf}
              />
            </g>
          )}

          <g className="spine-flower-petals">
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-15"
                rx="7.6"
                ry="15"
                transform={`rotate(${deg})`}
                fill={`url(#petal-${uid})`}
                stroke="rgba(255, 255, 255, 0.42)"
                strokeWidth="0.7"
              />
            ))}
          </g>

          <g className="spine-flower-petals spine-flower-petals-inner">
            {[30, 90, 150, 210, 270, 330].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-8.5"
                rx="4.4"
                ry="8.5"
                transform={`rotate(${deg})`}
                fill={`url(#petal-${uid})`}
                opacity="0.85"
              />
            ))}
          </g>

          <circle r="7" fill={`url(#core-${uid})`} />
          <circle r="2.8" fill={spec.seed} opacity="0.95" />
        </svg>
      </span>
    </span>
  );
}

interface DecorBloom {
  top: string;
  size: number;
  tone: FlowerTone;
  offset: number;
}

const DECOR_BLOOMS: DecorBloom[] = [
  { top: '1.5%', size: 22, tone: 'rose', offset: -8 },
  { top: '7%', size: 30, tone: 'cyan', offset: 9 },
  { top: '13%', size: 20, tone: 'violet', offset: -10 },
  { top: '20%', size: 34, tone: 'cyan', offset: 8 },
  { top: '27%', size: 22, tone: 'gold', offset: -9 },
  { top: '34%', size: 28, tone: 'rose', offset: 10 },
  { top: '41%', size: 20, tone: 'cyan', offset: -10 },
  { top: '48%', size: 32, tone: 'violet', offset: 8 },
  { top: '55%', size: 22, tone: 'rose', offset: -9 },
  { top: '62%', size: 26, tone: 'cyan', offset: 10 },
  { top: '69%', size: 20, tone: 'gold', offset: -10 },
  { top: '76%', size: 30, tone: 'violet', offset: 8 },
  { top: '83%', size: 24, tone: 'cyan', offset: -9 },
  { top: '90%', size: 28, tone: 'rose', offset: 10 },
  { top: '96%', size: 20, tone: 'gold', offset: -8 },
  { top: '99.5%', size: 16, tone: 'violet', offset: 8 },
];

/**
 * The continuous "glass spine" that runs down the middle of the events
 * showcase. It is purely decorative and sits behind the event cards.
 */
export function FloralSpine() {
  return (
    <div className="floral-spine" aria-hidden="true">
      <div className="spine-glass-tube" />
      <div className="spine-core-line" />
      <div className="spine-sheen" />

      {DECOR_BLOOMS.map((bloom, index) => (
        <SpineFlower
          key={`${bloom.top}-${index}`}
          size={bloom.size}
          tone={bloom.tone}
          withLeaves
          swayDelay={(index % 7) * 0.55}
          style={{
            position: 'absolute',
            top: bloom.top,
            left: `calc(50% + ${bloom.offset}px)`,
            marginLeft: -bloom.size / 2,
            marginTop: -bloom.size / 2,
          }}
        />
      ))}
    </div>
  );
}
