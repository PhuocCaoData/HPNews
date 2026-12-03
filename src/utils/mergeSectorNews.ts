import type { FTArticle, IndustryFeed } from '../config/siteConfig';
import type { RadarFeedItem } from '../hooks/useRadarFeed';

const SECTOR_ALIASES: Record<string, string[]> = {
  'ngan-hang': ['ngan hang'],
  'chung-khoan': ['chung khoan'],
  'bat-dong-san': ['bat dong san', 'khu cong nghiep'],
  thep: ['thep', 'vlxd', 'vat lieu xay dung'],
  'xay-dung': ['xay dung', 'dau tu cong', 'ha tang', 'vlxd'],
  dien: ['dien', 'nang luong'],
  'dau-khi': ['dau khi', 'xang dau', 'nang luong'],
  'van-tai-bien': ['van tai bien', 'cang bien', 'logistics'],
};

function foldVi(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function extractHostname(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    return new URL(rawUrl).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return '';
  }
}

function normalizeDedupUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  try {
    const u = new URL(rawUrl.trim());
    const cleanPath = u.pathname.replace(/\/+$/, '') || '/';
    return `${u.hostname.replace(/^www\./i, '').toLowerCase()}${cleanPath}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, '');
  }
}

function formatVnDateOnly(timestampMs: number): string {
  if (!Number.isFinite(timestampMs) || timestampMs <= 0) return 'Mới cập nhật';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date(timestampMs));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

export function matchesIndustry(item: RadarFeedItem, industry: IndustryFeed): boolean {
  const tickerSet = new Set(industry.tickers.map((t) => t.toUpperCase()));
  if (item.tickers.some((tk) => tickerSet.has(tk.toUpperCase()))) {
    return true;
  }
  const foldedSector = foldVi(item.sector || '');
  if (!foldedSector) return false;
  const foldedIndustry = foldVi(industry.name);
  if (foldedSector.includes(foldedIndustry) || foldedIndustry.includes(foldedSector)) {
    return true;
  }
  const aliases = SECTOR_ALIASES[industry.id] ?? [];
  return aliases.some((alias) => foldedSector.includes(alias));
}

function mapRadarItemToArticle(item: RadarFeedItem, industry: IndustryFeed): FTArticle {
  const iso = item.published_at || item.detected_at;
  const parsedMs = Date.parse(iso);
  const publishedAt = Number.isFinite(parsedMs) ? parsedMs : Date.now();
  const domain = extractHostname(item.source_url) || industry.officialLabels[0] || industry.name;
  const rawSnap = (item.exposure_snapshot || '').trim();
  const hasUsefulSnap = rawSnap.length > 0 && !rawSnap.startsWith('N/A');
  const summary = hasUsefulSnap
    ? rawSnap.length > 220
      ? `${rawSnap.slice(0, 217).trim()}...`
      : rawSnap
    : '';

  return {
    id: `radar-${item.id}`,
    slug: `radar-${item.id}`,
    kicker: item.source_name?.trim() || industry.name,
    sourceDomain: domain,
    title: item.title.trim(),
    summary,
    category: 'Ngành',
    author: '',
    date: formatVnDateOnly(publishedAt),
    publishedAt,
    readTime: '',
    externalUrl: item.source_url?.trim() || undefined,
    imagePlaceholder: {
      alt: item.title.trim(),
      caption: `Nguồn chính thức: ${domain}`,
      label: industry.name,
    },
    relatedIds: [],
    contentSections: summary ? [{ type: 'paragraph', text: summary }] : [],
  };
}

export function mergeSectorNews(
  radarItems: RadarFeedItem[],
  staticArticles: FTArticle[],
  industry: IndustryFeed
): FTArticle[] {
  const liveArticles = radarItems
    .filter((item) => matchesIndustry(item, industry))
    .map((item) => mapRadarItemToArticle(item, industry));

  const seenUrls = new Set<string>();
  const merged: FTArticle[] = [];

  for (const article of [...liveArticles, ...staticArticles]) {
    const urlKey = normalizeDedupUrl(article.externalUrl);
    if (urlKey) {
      if (seenUrls.has(urlKey)) continue;
      seenUrls.add(urlKey);
    }
    merged.push(article);
  }

  return merged.sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
}
