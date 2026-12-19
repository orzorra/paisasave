'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  formatter: (n: number) => string;
  className?: string;
}

export function AnimatedNumber({
  value,
  formatter,
  className,
}: AnimatedNumberProps) {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    if (prefersReduced) {
      currentRef.current = value;
      return;
    }
    const controls = animate(currentRef.current, value, {
      duration: 0.35,
      ease: 'easeOut',
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        currentRef.current = rounded;
        setDisplayValue(rounded);
      },
    });
    return () => controls.stop();
  }, [value, prefersReduced]);

  return (
    <span className={className}>
      {formatter(prefersReduced ? value : displayValue)}
    </span>
  );
}
