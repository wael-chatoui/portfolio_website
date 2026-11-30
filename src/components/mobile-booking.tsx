'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { CalendarDays } from 'lucide-react';
import { calendlyUrl } from '@/lib/site';

// Fixed booking button on phones: shown once the hero is out of view, hidden over the contact section.
export default function MobileBooking() {
  const t = useTranslations('hero');
  const [heroVisible, setHeroVisible] = useState(true);
  const [contactVisible, setContactVisible] = useState(false);

  useEffect(() => {
    const watch = (id: string, set: (visible: boolean) => void) => {
      const element = document.getElementById(id);
      if (!element) return undefined;
      const observer = new IntersectionObserver(([entry]) => set(entry.isIntersecting), { threshold: 0.1 });
      observer.observe(element);
      return observer;
    };
    const observers = [watch('hero', setHeroVisible), watch('contact', setContactVisible)];
    return () => observers.forEach((observer) => observer?.disconnect());
  }, []);

  const shown = !heroVisible && !contactVisible;

  return (
    <a
      href={calendlyUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-hidden={!shown}
      tabIndex={shown ? undefined : -1}
      className={`md:hidden fixed bottom-4 left-4 right-4 z-30 inline-flex items-center justify-center gap-2 min-h-12 rounded-full bg-text text-bg text-sm font-medium shadow-lg shadow-black/40 transition-all duration-300 ${shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
    >
      <CalendarDays size={18} aria-hidden="true" />
      {t('book')}
    </a>
  );
}
