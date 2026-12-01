import { useEffect, useMemo, useState } from 'react';
import {
  siteConfig,
  type ArticleCategory,
  type FTArticle,
} from '../config/siteConfig';
import {
  formatVietnameseDate,
  loadStaticNews,
  parseDateTimestamp,
  stripHtmlTags,
  type StaticSubstackArticle,
} from '../utils/staticNewsLoader';

export interface SubstackFeedResult {
  bigReadArticle: FTArticle;
  leadArticle: FTArticle;
  leftSubArticles: FTArticle[];
  editorsPicks: FTArticle[];
  feedArticles: FTArticle[];
  allArticles: FTArticle[];
  isFromStaticJson: boolean;
}

function appendDefaultUtmToLink(rawUrl?: string): string {
  const base = rawUrl?.trim() || siteConfig.navLinks.newsletter.url;
  try {
    const parsed = new URL(base);
    const defaultParams = new URLSearchParams(siteConfig.defaultUtm);
    defaultParams.forEach((value, key) => {
      if (!parsed.searchParams.has(key)) {
        parsed.searchParams.set(key, value);
      }
    });
    return parsed.toString();
  } catch {
    const separator = base.includes('?') ? '&' : '?';
    return `${base}${separator}${siteConfig.defaultUtm}`;
  }
}

function inferCategory(item: StaticSubstackArticle): ArticleCategory {
  const raw = [item.category ?? '', ...(item.categories ?? []), item.kicker ?? '']
    .join(' ')
    .toLowerCase();
  if (raw.includes('ngành') || raw.includes('nganh') || raw.includes('sector')) {
    return 'Ngành';
  }
  if (raw.includes('cổ phiếu') || raw.includes('co phieu') || raw.includes('stock')) {
    return 'Cổ phiếu';
  }
  if (raw.includes('phương pháp') || raw.includes('phuong phap') || raw.includes('method')) {
    return 'Phương pháp';
  }
  if (raw.includes('góc nhìn') || raw.includes('goc nhin') || raw.includes('opinion')) {
    return 'Góc nhìn';
  }
  return 'Vĩ mô';
}

function mapStaticSubstackArticles(items: StaticSubstackArticle[]): FTArticle[] {
  const defaultBigRead =
    siteConfig.fallbackArticles.find((a) => a.isBigRead) ?? siteConfig.fallbackArticles[1];
  const defaultLead =
    siteConfig.fallbackArticles.find((a) => a.isLead) ?? siteConfig.fallbackArticles[0];

  return items
    .filter((item) => Boolean(item && item.title && item.title.trim()))
    .map((item, index) => {
      const cleanTitle = stripHtmlTags(item.title);
      const rawSummary = stripHtmlTags(item.excerpt || item.summary || '');
      const cleanSummary =
        rawSummary.length > 260 ? `${rawSummary.slice(0, 257).trim()}...` : rawSummary;

      const defaultFallback =
        index === 0
          ? defaultBigRead
          : index === 1
            ? defaultLead
            : siteConfig.fallbackArticles[index % siteConfig.fallbackArticles.length];

      const category = inferCategory(item);
      const rawThumb = (item.thumbnail || item.image || '').trim();
      const safeThumb = /^https?:\/\/|^\//i.test(rawThumb) ? rawThumb : undefined;
      const publishedAt = parseDateTimestamp(item.pubDate);

      const kicker =
        item.kicker?.trim() ||
        (index === 0 ? 'The Big Read · HP News' : defaultFallback.kicker);

      const slugBase = cleanTitle
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48);

      return {
        id: item.id?.trim() || `substack-${index}-${slugBase || 'post'}`,
        slug: slugBase || `substack-post-${index}`,
        kicker,
        title: cleanTitle,
        summary: cleanSummary || defaultFallback.summary,
        category,
        author: '',
        date:
          formatVietnameseDate(publishedAt) ||
          item.pubDate?.trim() ||
          defaultFallback.date,
        publishedAt: publishedAt || undefined,
        readTime: '',
        isBigRead: index === 0,
        isLead: index === 1,
        externalUrl: appendDefaultUtmToLink(item.url || item.link),
        imagePlaceholder: {
          src: safeThumb || defaultFallback.imagePlaceholder.src,
          alt: cleanTitle,
          caption: defaultFallback.imagePlaceholder.caption,
          label: index === 0 ? 'The Big Read' : category,
        },
        relatedIds: defaultFallback.relatedIds,
        contentSections: [
          {
            type: 'paragraph',
            text: cleanSummary || defaultFallback.summary,
          },
        ],
      };
    });
}

export function useSubstackFeed(): SubstackFeedResult {
  const [substackArticles, setSubstackArticles] = useState<FTArticle[] | null>(null);

  useEffect(() => {
    let active = true;

    loadStaticNews().then((payload) => {
      if (!active || !payload?.substack || payload.substack.length === 0) {
        return;
      }
      const mapped = mapStaticSubstackArticles(payload.substack);
      if (mapped.length > 0) {
        setSubstackArticles(mapped);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  return useMemo(() => {
    const fallbackLead =
      siteConfig.fallbackArticles.find((a) => a.isLead) ?? siteConfig.fallbackArticles[0];
    const fallbackBigRead =
      siteConfig.fallbackArticles.find((a) => a.isBigRead) ?? siteConfig.fallbackArticles[1];

    const hasStaticSubstack =
      Array.isArray(substackArticles) && substackArticles.length > 0;

    // Bài mới nhất (index 0) -> The Big Read (cột giữa)
    const bigReadArticle = hasStaticSubstack ? substackArticles[0] : fallbackBigRead;

    // Cột phải (Editor's Picks): ưu tiên lấy từ mảng substack (index 1..3), thiếu thì bổ sung từ siteConfig.editorsPicks
    const editorsPicks: FTArticle[] = [];
    if (hasStaticSubstack && substackArticles.length > 1) {
      const substackPicks = substackArticles.slice(1, 4).map((item, idx) => ({
        ...item,
        isEditorsPick: true,
        imagePlaceholder: {
          ...item.imagePlaceholder,
          src:
            item.imagePlaceholder.src ||
            siteConfig.editorsPicks[idx]?.imagePlaceholder.src,
        },
      }));
      editorsPicks.push(...substackPicks);
    }
    for (const fallbackPick of siteConfig.editorsPicks) {
      if (editorsPicks.length >= 3) break;
      if (!editorsPicks.some((p) => p.id === fallbackPick.id)) {
        editorsPicks.push(fallbackPick);
      }
    }

    // Cột trái trang chủ: dùng các bài Substack tiếp theo (nếu có > 4 bài) hoặc fallbackArticles từ siteConfig.ts
    const leadArticle =
      hasStaticSubstack && substackArticles.length >= 5
        ? substackArticles[4]
        : fallbackLead;

    const leftSubArticles: FTArticle[] = [];
    if (hasStaticSubstack && substackArticles.length >= 6) {
      leftSubArticles.push(...substackArticles.slice(5, 7));
    }

    if (leftSubArticles.length < 2) {
      const usedIds = new Set<string>([
        bigReadArticle.id,
        leadArticle.id,
        ...editorsPicks.map((a) => a.id),
        ...leftSubArticles.map((a) => a.id),
      ]);
      const fallbackRelated = fallbackLead.relatedIds
        .map((id) => siteConfig.articles.find((a) => a.id === id))
        .filter((item): item is FTArticle => item !== undefined && !usedIds.has(item.id));

      for (const candidate of [...fallbackRelated, ...siteConfig.fallbackArticles]) {
        if (leftSubArticles.length >= 2) break;
        if (!usedIds.has(candidate.id)) {
          leftSubArticles.push(candidate);
          usedIds.add(candidate.id);
        }
      }
    }

    const feedArticles = hasStaticSubstack
      ? [
          ...substackArticles,
          ...siteConfig.fallbackArticles.filter(
            (fb) => !substackArticles.some((r) => r.id === fb.id)
          ),
        ]
      : siteConfig.fallbackArticles;

    const allArticles = [
      ...feedArticles,
      ...editorsPicks.filter((pick) => !feedArticles.some((f) => f.id === pick.id)),
    ];

    return {
      bigReadArticle,
      leadArticle,
      leftSubArticles,
      editorsPicks,
      feedArticles,
      allArticles,
      isFromStaticJson: hasStaticSubstack,
    };
  }, [substackArticles]);
}
