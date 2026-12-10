import { motion, useReducedMotion } from 'motion/react';

interface BlockRevealTextProps {
  lines: string[];
  className?: string;
  blockColorClass?: string;
  delayOffset?: number;
}

export function BlockRevealText({
  lines,
  className = '',
  blockColorClass = 'bg-cyan-300',
  delayOffset = 0,
}: BlockRevealTextProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
        {lines.map((line, index) => (
          <span key={`${line}-${index}`} className="inline-block">
            {line}
          </span>
        ))}
      </span>
    );
  }

  return (
    <span className={`inline-flex flex-col items-start gap-1 ${className}`}>
      {lines.map((line, index) => {
        const baseDelay = delayOffset + index * 0.1;
        return (
          <span
            key={`${line}-${index}`}
            className="relative inline-block overflow-hidden align-top"
          >
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: 0.45,
                delay: baseDelay + 0.14,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="inline-block"
            >
              {line}
            </motion.span>
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0, transformOrigin: 'left center' }}
              whileInView={{
                scaleX: [0, 1, 1, 0],
                transformOrigin: ['left center', 'left center', 'right center', 'right center'],
              }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: 0.62,
                delay: baseDelay,
                times: [0, 0.42, 0.56, 1],
                ease: [0.65, 0, 0.35, 1],
              }}
              className={`pointer-events-none absolute inset-0 z-10 ${blockColorClass}`}
            />
          </span>
        );
      })}
    </span>
  );
}
