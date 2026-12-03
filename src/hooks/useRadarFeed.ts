import { useCallback, useEffect, useRef, useState } from 'react';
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

export function formatVnTimeSeconds(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

async function fetchRadarFromUrl(url: string): Promise<RadarFeedPayload> {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const rawText = await res.text();
  const data = JSON.parse(rawText) as RadarFeedPayload;
  if (!data || !Array.isArray(data.items)) {
    throw new Error('Schema không hợp lệ');
  }
  return data;
}

export function useRadarFeed() {
  const [feed, setFeed] = useState<RadarFeedPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<'github_raw' | 'local_fallback' | null>(null);
  const mountedRef = useRef(true);

  const refresh = useCallback(async (isManual = false) => {
    const startedAt = Date.now();
    if (isManual) setIsRefreshing(true);

    const cacheBust = Date.now();
    const candidates: { key: 'github_raw' | 'local_fallback'; label: string; url: string }[] = [
      {
        key: 'github_raw',
        label: 'GitHub Raw',
        url: `${siteConfig.radarFeedUrl}?t=${cacheBust}`,
      },
      {
        key: 'local_fallback',
        label: 'Local /data',
        url: `/data/radar_feed.json?t=${cacheBust}`,
      },
    ];

    const failures: string[] = [];
    let resolved: RadarFeedPayload | null = null;
    let resolvedKey: 'github_raw' | 'local_fallback' | null = null;

    for (const src of candidates) {
      try {
        resolved = await fetchRadarFromUrl(src.url);
        resolvedKey = src.key;
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi mạng';
        failures.push(`${src.label}: ${msg}`);
      }
    }

    if (isManual) {
      const elapsed = Date.now() - startedAt;
      if (elapsed < 350) {
        await new Promise((r) => window.setTimeout(r, 350 - elapsed));
      }
    }

    if (!mountedRef.current) return;

    setLastCheckedAt(formatVnTimeSeconds(new Date()));
    if (resolved) {
      setFeed(resolved);
      setActiveSource(resolvedKey);
      setError(false);
      setErrorDetail(null);
    } else {
      setError(true);
      setErrorDetail(failures.join(' | '));
      setFeed(null);
      setActiveSource(null);
    }
    setLoading(false);
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh(false);
    const timer = window.setInterval(() => void refresh(false), siteConfig.radarRefreshMs);
    return () => {
      mountedRef.current = false;
      window.clearInterval(timer);
    };
  }, [refresh]);

  return { feed, loading, isRefreshing, error, errorDetail, lastCheckedAt, activeSource, refresh };
}

export type UseRadarFeedState = ReturnType<typeof useRadarFeed>;
