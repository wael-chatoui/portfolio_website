'use client';

import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { analyticsExcluded, filterAnalyticsEvent } from '@/lib/analytics-policy';

export default function SiteAnalytics({ enabled }: { enabled: boolean }) {
  const [context, setContext] = useState<{ excluded: boolean } | null>(null);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/analytics/exclusion', { cache:'no-store', signal:controller.signal });
        const result = await response.json();
        if (response.ok && typeof result.excluded === 'boolean') setContext(result);
      } catch { /* An unavailable exclusion check leaves collection disabled. */ }
    }
    void load(); return () => controller.abort();
  }, [enabled]);
  if (!enabled || !context) return null;
  return <Analytics mode="production" debug={false} beforeSend={event => filterAnalyticsEvent(event, analyticsExcluded(document.cookie, context.excluded))} />;
}
