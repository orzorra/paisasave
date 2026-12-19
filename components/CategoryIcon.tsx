'use client';

import {
  AirplaneTilt,
  Coffee,
  GasPump,
  Heart,
  House,
  Money,
  PiggyBank,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Tag,
} from '@phosphor-icons/react';
import type { CategoryIconName } from '@/types/models';

interface CategoryIconProps {
  name: CategoryIconName;
  className?: string;
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: CategoryIconProps) {
  switch (name) {
    case 'PiggyBank':
      return <PiggyBank weight="duotone" className={className} aria-hidden="true" />;
    case 'House':
      return <House weight="duotone" className={className} aria-hidden="true" />;
    case 'GasPump':
      return <GasPump weight="duotone" className={className} aria-hidden="true" />;
    case 'Coffee':
      return <Coffee weight="duotone" className={className} aria-hidden="true" />;
    case 'ShoppingCart':
      return <ShoppingCart weight="duotone" className={className} aria-hidden="true" />;
    case 'ShoppingBag':
      return <ShoppingBag weight="duotone" className={className} aria-hidden="true" />;
    case 'Receipt':
      return <Receipt weight="duotone" className={className} aria-hidden="true" />;
    case 'AirplaneTilt':
      return <AirplaneTilt weight="duotone" className={className} aria-hidden="true" />;
    case 'Heart':
      return <Heart weight="duotone" className={className} aria-hidden="true" />;
    case 'Money':
      return <Money weight="duotone" className={className} aria-hidden="true" />;
    case 'Tag':
    default:
      return <Tag weight="duotone" className={className} aria-hidden="true" />;
  }
}
