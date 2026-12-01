import { useEffect, useMemo, useState } from 'react';
import {
  siteConfig,
  type FTArticle,
  type IndustryFeed,
} from '../config/siteConfig';
import {
  formatVietnameseDate,
  loadStaticNews,
  normalizeDomain,
  parseDateTimestamp,
  stripHtmlTags,
  type StaticIndustryArticle,
  type StaticNewsPayload,
} from '../utils/staticNewsLoader';

export interface IndustryFeedState {
  articles: FTArticle[];
  liveCount: number;
  updatedAt?: string;
  isLoading: boolean;
  isFallback: boolean;
  notice: string | null;
}

function mapStaticIndustryArticles(
  items: StaticIndustryArticle[],
  industry: IndustryFeed
): FTArticle[] {
  const seen = new Set<string>();

  return [...items]
    .filter((item) => Boolean(item && item.title && item.title.trim()))
    .map((item, idx) => {
      const cleanTitle = stripHtmlTags(item.title);
      const rawExcerpt = stripHtmlTags(item.excerpt || '');
      const cleanSummary =
        rawExcerpt.length > 220
          ? `${rawExcerpt.slice(0, 217).trim()}...`
          : rawExcerpt ||
            `Bản tin chính thức từ ${item.sourceDomain || item.sourceName} thuộc ngành ${industry.name}.`;

      const normalizedDomain =
        normalizeDomain(item.sourceDomain || item.url) ||
        industry.officialLabels[0] ||
        industry.name;
      const cleanSourceName = stripHtmlTags(item.sourceName || '');
      const kicker =
        cleanSourceName &&
        cleanSourceName.toLowerCase() !== normalizedDomain.toLowerCase()
          ? cleanSourceName
          : industry.name;

      const publishedAt = parseDateTimestamp(item.pubDate);

      return {
        id: item.id?.trim() || `industry-${industry.id}-${idx}`,
        slug: `industry-${industry.id}-${idx}`,
        kicker,
        sourceDomain: normalizedDomain,
        title: cleanTitle,
        summary: cleanSummary,
        category: 'Ngành' as const,
        author: '',
        date:
          formatVietnameseDate(publishedAt) ||
          item.pubDate?.trim() ||
          'Mới cập nhật',
        publishedAt: publishedAt || undefined,
        readTime: '',
        externalUrl: item.url?.trim() || undefined,
        imagePlaceholder: {
          alt: cleanTitle,
          caption: `Nguồn chính thức: ${normalizedDomain}`,
          label: industry.name,
        },
        relatedIds: [],
        contentSections: [
          {
            type: 'paragraph' as const,
            text: cleanSummary,
          },
        ],
      };
    })
    .filter((article) => {
      const key = article.title.toLowerCase().slice(0, 80);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => (b.publishedAt ?? 0) - (a.publishedAt ?? 0));
}

function getFallbackForIndustry(industry: IndustryFeed): FTArticle[] {
  const sectorFallback = siteConfig.fallbackArticles.filter(
    (a) => a.category === 'Ngành' && !a.isBigRead
  );
  const otherFallback = siteConfig.fallbackArticles.filter(
    (a) => a.category !== 'Ngành' && !a.isBigRead
  );
  const ordered = [...sectorFallback, ...otherFallback];

  const keywords = [
    industry.name.toLowerCase(),
    ...industry.tickers.map((t) => t.toLowerCase()),
  ];

  const matching = ordered.filter((article) => {
    const blob = `${article.title} ${article.kicker} ${article.summary} ${
      article.chartSymbol ?? ''
    }`.toLowerCase();
    return keywords.some((kw) => kw.length >= 2 && blob.includes(kw));
  });

  const rest = ordered.filter((a) => !matching.some((m) => m.id === a.id));
  return [...matching, ...rest];
}

export function useIndustryFeed(
  industry: IndustryFeed,
  enabled: boolean
): IndustryFeedState {
  const [payload, setPayload] = useState<StaticNewsPayload | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;

    loadStaticNews().then((data) => {
      if (!active) return;
      setPayload(data);
      setLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [enabled]);

  return useMemo(() => {
    const fallbackPool = getFallbackForIndustry(industry);
    const rawIndustryItems = payload?.industries?.[industry.id];

    if (Array.isArray(rawIndustryItems) && rawIndustryItems.length > 0) {
      const mapped = mapStaticIndustryArticles(rawIndustryItems, industry);
      if (mapped.length > 0) {
        return {
          articles: mapped,
          liveCount: mapped.length,
          updatedAt: payload?.updatedAt,
          isLoading: false,
          isFallback: false,
          notice: null,
        };
      }
    }

    return {
      articles: fallbackPool,
      liveCount: 0,
      updatedAt: payload?.updatedAt,
      isLoading: enabled && !loaded,
      isFallback: true,
      notice:
        enabled && !loaded
          ? null
          : 'Đang hiển thị bài phân tích mẫu từ HP News (chưa có dữ liệu tĩnh /data/news.json cho ngành này).',
    };
  }, [industry, enabled, payload, loaded]);
}
