import { useCallback, useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig';

export interface RadarFeedItem {
  id: string;
  published_at: string | null;
  detected_at: string;
  source_name: string;
  source_url: string;
  title: string;
  sector: string;
  tickers: string[];
  impact_sign: '+' | '-' | 'Mixed' | string;
  exposure_snapshot: string;
  citation: string;
}

export interface RadarFeedPayload {
  updated_at: string;
  disclaimer: string;
  items: RadarFeedItem[];
}

export function formatVnDateTime(iso?: string | null): string {
  if (!iso) return 'N/A';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('hour')}:${get('minute')} ${get('day')}/${get('month')}/${get('year')}`;
}

export function useRadarFeed() {
  const [feed, setFeed] = useState<RadarFeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const refresh = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch(`${siteConfig.radarFeedUrl}?t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as RadarFeedPayload;
      if (!data || !Array.isArray(data.items)) throw new Error('Invalid schema');
      setFeed(data);
      setError(false);
    } catch {
      setError(true);
      setFeed(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh(false);
    const timer = window.setInterval(() => void refresh(false), siteConfig.radarRefreshMs);
    return () => window.clearInterval(timer);
  }, [refresh]);

  return { feed, loading, refreshing, error, refresh };
}
