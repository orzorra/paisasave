'use client';

import {
  AirplaneTilt,
  Car,
  DeviceMobile,
  GraduationCap,
  Heart,
  House,
  PiggyBank,
  Target,
} from '@phosphor-icons/react';
import type { GoalIconKey } from '@/types/models';

interface GoalIconProps {
  name: GoalIconKey;
  className?: string;
}

export function GoalIcon({ name, className = 'w-5 h-5' }: GoalIconProps) {
  switch (name) {
    case 'DeviceMobile':
      return <DeviceMobile weight="duotone" className={className} aria-hidden="true" />;
    case 'AirplaneTilt':
      return <AirplaneTilt weight="duotone" className={className} aria-hidden="true" />;
    case 'House':
      return <House weight="duotone" className={className} aria-hidden="true" />;
    case 'Car':
      return <Car weight="duotone" className={className} aria-hidden="true" />;
    case 'GraduationCap':
      return <GraduationCap weight="duotone" className={className} aria-hidden="true" />;
    case 'Heart':
      return <Heart weight="duotone" className={className} aria-hidden="true" />;
    case 'PiggyBank':
      return <PiggyBank weight="duotone" className={className} aria-hidden="true" />;
    case 'Target':
    default:
      return <Target weight="duotone" className={className} aria-hidden="true" />;
  }
}
