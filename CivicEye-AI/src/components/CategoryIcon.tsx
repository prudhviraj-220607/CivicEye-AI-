import React from 'react';
import {
  AlertOctagon,
  Droplets,
  LightbulbOff,
  Trash2,
  Waves,
  Wrench,
} from 'lucide-react';
import type { IssueCategoryId } from '../types';

interface CategoryIconProps {
  category: IssueCategoryId;
  size?: number;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ category, size = 20 }) => {
  switch (category) {
    case 'potholes':
      return <AlertOctagon size={size} aria-hidden="true" />;
    case 'garbage':
      return <Trash2 size={size} aria-hidden="true" />;
    case 'streetlights':
      return <LightbulbOff size={size} aria-hidden="true" />;
    case 'water_leakage':
      return <Droplets size={size} aria-hidden="true" />;
    case 'drainage':
      return <Waves size={size} aria-hidden="true" />;
    default:
      return <Wrench size={size} aria-hidden="true" />;
  }
};
