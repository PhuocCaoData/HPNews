export interface StaticSubstackArticle {
  id?: string;
  title: string;
  excerpt?: string;
  summary?: string;
  url?: string;
  link?: string;
  pubDate?: string;
  thumbnail?: string;
  image?: string;
  kicker?: string;
  category?: string;
  categories?: string[];
}

export interface StaticIndustryArticle {
  id: string;
  title: string;
  excerpt: string;
  url: string;
  pubDate: string;
  sourceName: string;
  sourceDomain: string;
}

export interface StaticNewsPayload {
  updatedAt?: string;
  substack?: StaticSubstackArticle[];
  industries?: Record<string, StaticIndustryArticle[]>;
}

const STATIC_NEWS_PATH = '/data/news.json';

let cachedNewsPromise: Promise<StaticNewsPayload | null> | null = null;

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
}

export function stripHtmlTags(html: string): string {
  if (!html) return '';
  return decodeHtmlEntities(html.replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseDateTimestamp(pubDate?: string): number {
  if (!pubDate) return 0;
  const trimmed = pubDate.trim();
  // Hỗ trợ định dạng DD/MM/YYYY nếu file JSON lưu ngày kiểu Việt Nam
  const vnMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (vnMatch) {
    const day = Number(vnMatch[1]);
    const month = Number(vnMatch[2]) - 1;
    const year = Number(vnMatch[3]);
    const ts = new Date(year, month, day).getTime();
    return Number.isNaN(ts) ? 0 : ts;
  }

  const isoLike = new Date(trimmed.replace(' ', 'T')).getTime();
  if (!Number.isNaN(isoLike)) return isoLike;

  const fallback = new Date(trimmed).getTime();
  return Number.isNaN(fallback) ? 0 : fallback;
}

export function formatVietnameseDate(timestamp: number): string {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function normalizeDomain(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return '';
  if (/^https?:\/\//i.test(cleaned)) {
    try {
      return new URL(cleaned).hostname.replace(/^www\./i, '');
    } catch {
      return cleaned.replace(/^https?:\/\/(www\.)?/i, '').split('/')[0];
    }
  }
  return cleaned.replace(/^www\./i, '').split('/')[0];
}

/**
 * Đọc file tĩnh /data/news.json đúng 1 lần duy nhất cho toàn bộ ứng dụng.
 * Nếu file chưa tồn tại hoặc trả về HTML/lỗi, trả về null để tự fallback về siteConfig.ts.
 */
export function loadStaticNews(): Promise<StaticNewsPayload | null> {
  if (cachedNewsPromise) {
    return cachedNewsPromise;
  }

  cachedNewsPromise = fetch(STATIC_NEWS_PATH, {
    headers: { Accept: 'application/json' },
  })
    .then(async (response) => {
      if (!response.ok) return null;
      const text = await response.text();
      const trimmed = text.trim();
      if (!trimmed.startsWith('{')) return null;

      const parsed = JSON.parse(trimmed) as StaticNewsPayload;
      if (!parsed || typeof parsed !== 'object') return null;

      const hasValidShape =
        typeof parsed.updatedAt === 'string' ||
        Array.isArray(parsed.substack) ||
        (parsed.industries !== undefined && typeof parsed.industries === 'object');

      return hasValidShape ? parsed : null;
    })
    .catch(() => null);

  return cachedNewsPromise;
}
