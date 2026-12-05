import React, { useState } from 'react';
import { Dumbbell } from 'lucide-react';

export const FITNEX_IMAGES = {
  heroGym: '/src/assets/images/hero_athletic_gym_1796505885707.jpg',
  personalTraining: '/src/assets/images/personal_training_session_1796505884868.jpg',
  yogaStudio: '/src/assets/images/yoga_studio_class_1796505884954.jpg',
  groupHiit: '/src/assets/images/group_hiit_conditioning_1796505886159.jpg',
  cardioFacility: '/src/assets/images/cardio_recovery_facility_1796505886407.jpg',
  nutritionPrep: '/src/assets/images/nutrition_meal_prep_1796505885719.jpg',
} as const;

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#111315] via-[#202428] to-[#111315] text-[#F5F5F0]/70 p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Dumbbell className="w-8 h-8 text-[#C6FF45] mb-2" />
        <span className="text-xs tracking-wide uppercase font-medium">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
