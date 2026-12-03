import type { FTArticle } from '../config/siteConfig';
import type { RadarFeedItem } from '../hooks/useRadarFeed';

export const ROLLING_7_DAYS_MS = 7 * 86_400_000;
const VN_TZ = 'Asia/Ho_Chi_Minh';

export interface Archive7DayItem {
  id: string;
  title: string;
  timestamp: number;
  sourceName: string;
  sourceUrl?: string;
  articleId?: string;
  sector: string;
  tickers: string[];
  impactSign?: string;
  exposureSnapshot?: string;
  citation?: string;
  summary?: string;
}

export interface Rolling7DayBucket {
  key: string;
  offset: number;
  label: string;
  shortLabel: string;
  dateShort: string;
  items: Archive7DayItem[];
}

export interface Rolling7DaysResult {
  buckets: Rolling7DayBucket[];
  allItems: Archive7DayItem[];
  totalCount: number;
  cutoffMs: number;
}

export interface Archive7DaysScope {
  title: string;
  subtitle?: string;
  items: Archive7DayItem[];
}

function getVnParts(ms: number, withTime = false): Record<string, string> {
  const opts: Intl.DateTimeFormatOptions = {
    timeZone: VN_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  };
  const out: Record<string, string> = {};
  for (const p of new Intl.DateTimeFormat('en-GB', opts).formatToParts(new Date(ms))) {
    out[p.type] = p.value;
  }
  return out;
}

function normalizeUrlKey(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl.trim());
    return `${u.hostname.replace(/^www\./i, '').toLowerCase()}${u.pathname.replace(/\/+$/, '') || '/'}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

export function foldVietnameseText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}

export function formatVnTimestamp(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return 'N/A';
  const p = getVnParts(ms, true);
  return `${p.hour}:${p.minute} ${p.day}/${p.month}/${p.year}`;
}

export function parseArticleTimestamp(article: FTArticle): number {
  if (typeof article.publishedAt === 'number' && Number.isFinite(article.publishedAt)) return article.publishedAt;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((article.date || '').trim());
  if (!m) return 0;
  const parsed = Date.parse(`${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}T08:00:00+07:00`);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function radarItemToArchiveItem(item: RadarFeedItem): Archive7DayItem {
  const parsed = Date.parse(item.published_at || item.detected_at);
  return {
    id: `radar-${item.id}`,
    title: item.title.trim(),
    timestamp: Number.isFinite(parsed) ? parsed : 0,
    sourceName: item.source_name?.trim() || 'Nguồn chính thức',
    sourceUrl: item.source_url?.trim() || undefined,
    sector: item.sector?.trim() || 'Vĩ mô & Chính sách',
    tickers: Array.isArray(item.tickers) ? item.tickers : [],
    impactSign: item.impact_sign,
    exposureSnapshot: item.exposure_snapshot?.trim() || undefined,
    citation: item.citation?.trim() || undefined,
  };
}

export function articleToArchiveItem(article: FTArticle, fallbackSector?: string): Archive7DayItem {
  const ticker = article.chartSymbol ? article.chartSymbol.split('·')[0].trim().replace(/^[^:]+:/, '') : '';
  return {
    id: article.id,
    title: article.title.trim(),
    timestamp: parseArticleTimestamp(article),
    sourceName: article.sourceDomain || article.kicker || 'HP News',
    sourceUrl: article.externalUrl,
    articleId: article.externalUrl ? undefined : article.id,
    sector: fallbackSector || article.category,
    tickers: ticker && /^[A-Z0-9]{2,6}$/.test(ticker) ? [ticker] : [],
    summary: article.summary?.trim() || undefined,
  };
}

export function dedupArchiveItems(items: Archive7DayItem[]): Archive7DayItem[] {
  const seenUrls = new Set<string>();
  const seenIds = new Set<string>();
  const out: Archive7DayItem[] = [];
  for (const item of items) {
    const urlKey = normalizeUrlKey(item.sourceUrl);
    if (urlKey && seenUrls.has(urlKey)) continue;
    if (seenIds.has(item.id)) continue;
    if (urlKey) seenUrls.add(urlKey);
    seenIds.add(item.id);
    out.push(item);
  }
  return out;
}

export function groupRolling7Days(items: Archive7DayItem[], nowMs: number = Date.now()): Rolling7DaysResult {
  const cutoffMs = nowMs - ROLLING_7_DAYS_MS;
  const buckets: Rolling7DayBucket[] = [];
  const bucketMap = new Map<string, Rolling7DayBucket>();

  for (let offset = 0; offset < 7; offset += 1) {
    const p = getVnParts(nowMs - offset * 86_400_000);
    const key = `${p.year}-${p.month}-${p.day}`;
    const dateShort = `${p.day}/${p.month}`;
    const prefix = offset === 0 ? 'Hôm nay' : offset === 1 ? 'Hôm qua' : `${offset} ngày trước`;
    const shortPrefix = offset === 0 ? 'Hôm nay' : offset === 1 ? 'Hôm qua' : `${offset}N trước`;
    const bucket: Rolling7DayBucket = {
      key,
      offset,
      label: `${prefix} · ${dateShort}`,
      shortLabel: `${shortPrefix} · ${dateShort}`,
      dateShort,
      items: [],
    };
    buckets.push(bucket);
    bucketMap.set(key, bucket);
  }

  const allItems = dedupArchiveItems(items)
    .filter((it) => Number.isFinite(it.timestamp) && it.timestamp >= cutoffMs)
    .sort((a, b) => b.timestamp - a.timestamp);

  for (const item of allItems) {
    const p = getVnParts(item.timestamp);
    const target = bucketMap.get(`${p.year}-${p.month}-${p.day}`) ?? buckets[buckets.length - 1];
    target.items.push(item);
  }

  return { buckets, allItems, totalCount: allItems.length, cutoffMs };
}
