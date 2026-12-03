import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BarChart3 } from 'lucide-react';
import {
  buildTrackedUrl,
  resolveSectorChartPreset,
  siteConfig,
  type FTArticle,
  type NavSection,
} from '../config/siteConfig';
import { useIndustryFeed } from '../hooks/useIndustryFeed';
import { useRadarFeed } from '../hooks/useRadarFeed';
import { matchesIndustry, mergeSectorNews } from '../utils/mergeSectorNews';
import {
  articleToArchiveItem,
  radarItemToArchiveItem,
  type Archive7DaysScope,
} from '../utils/rolling7Days';
import { Archive7DaysDrawer } from './Archive7DaysDrawer';
import { EditorialMedia } from './EditorialMedia';
import { DailyStockPulseSection } from './DailyStockPulseSection';
import { LivePolicyRadarSection } from './LivePolicyRadarSection';
import { TradingViewMiniChart } from './TradingViewMiniChart';

interface FTFrontPageProps {
  activeSection: NavSection;
  selectedIndustryId: string;
  searchQuery: string;
  filteredArticles: FTArticle[];
  mostReadArticles: FTArticle[];
  bigReadArticle: FTArticle;
  leadArticle: FTArticle;
  leftSubArticles: FTArticle[];
  editorsPicks: FTArticle[];
  onOpenArticle: (articleId: string) => void;
  onSelectSection: (section: NavSection) => void;
  onResetFilters: () => void;
}

type IndustryTimeRange = '180d' | '30d' | '7d';

const HERO_INDUSTRY_LIMIT = 4;
const INITIAL_ARCHIVE_VISIBLE = 9;
const INDUSTRY_LOAD_MORE_STEP = 9;
const READ_INDUSTRY_IDS_KEY = 'hpnews_read_industry_article_ids';

const TIME_RANGE_OPTIONS: {
  id: IndustryTimeRange;
  label: string;
  shortLabel: string;
  days: number;
}[] = [
  { id: '180d', label: 'Tất cả (6 tháng)', shortLabel: '6 tháng', days: 180 },
  { id: '30d', label: '30 ngày', shortLabel: '30 ngày', days: 30 },
  { id: '7d', label: '7 ngày', shortLabel: '7 ngày', days: 7 },
];

function ArticleTrigger({
  article,
  onOpenArticle,
  onBeforeOpen,
  className,
  children,
}: {
  article: FTArticle;
  onOpenArticle: (articleId: string) => void;
  onBeforeOpen?: (articleId: string) => void;
  className: string;
  children: ReactNode;
}) {
  if (article.externalUrl) {
    const anchorClass = /\b(flex|grid)\b/.test(className)
      ? className
      : `block ${className}`;
    return (
      <a
        href={article.externalUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onBeforeOpen?.(article.id)}
        className={anchorClass}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={() => {
        onBeforeOpen?.(article.id);
        onOpenArticle(article.id);
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export function FTFrontPage({
  activeSection,
  selectedIndustryId,
  searchQuery,
  filteredArticles,
  mostReadArticles,
  bigReadArticle,
  leadArticle,
  leftSubArticles,
  editorsPicks: incomingEditorsPicks,
  onOpenArticle,
  onSelectSection,
  onResetFilters,
}: FTFrontPageProps) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);
  const [industryTimeRange, setIndustryTimeRange] =
    useState<IndustryTimeRange>('180d');
  const [archiveVisibleCount, setArchiveVisibleCount] = useState(
    INITIAL_ARCHIVE_VISIBLE
  );
  const [selectedTopicTag, setSelectedTopicTag] = useState<string>('ALL');
  const [archiveScope, setArchiveScope] = useState<Archive7DaysScope | null>(null);
  const [readArticleIds, setReadArticleIds] = useState<Set<string>>(() => {
    try {
      const raw = window.localStorage.getItem(READ_INDUSTRY_IDS_KEY);
      if (!raw) return new Set<string>();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed)
        ? new Set<string>(parsed.map(String))
        : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const markIndustryArticleRead = (articleId: string) => {
    setReadArticleIds((prev) => {
      if (prev.has(articleId)) return prev;
      const next = new Set(prev);
      next.add(articleId);
      try {
        window.localStorage.setItem(
          READ_INDUSTRY_IDS_KEY,
          JSON.stringify(Array.from(next).slice(-300))
        );
      } catch {
        // ignore storage restriction
      }
      return next;
    });
  };

  useEffect(() => {
    setIndustryTimeRange('180d');
    setArchiveVisibleCount(INITIAL_ARCHIVE_VISIBLE);
  }, [selectedIndustryId]);

  useEffect(() => {
    setSelectedTopicTag('ALL');
  }, [activeSection, searchQuery]);

  const isIndustryTab = activeSection === 'Ngành' && searchQuery.trim().length === 0;
  const isFilteredView =
    (activeSection !== 'Trang chủ' && activeSection !== 'Ngành') ||
    searchQuery.trim().length > 0;

  const [chartSectorId, setChartSectorId] = useState<string | null>(() =>
    isIndustryTab ? selectedIndustryId : null
  );

  useEffect(() => {
    setChartSectorId(isIndustryTab ? selectedIndustryId : null);
  }, [isIndustryTab, selectedIndustryId]);

  const activeSectorChartPreset = useMemo(
    () => (chartSectorId ? resolveSectorChartPreset(chartSectorId) : null),
    [chartSectorId]
  );

  const activeChartItems = activeSectorChartPreset
    ? activeSectorChartPreset.items
    : siteConfig.chartPresets.macro.items;

  const chartSectionSubtitle = activeSectorChartPreset
    ? `Chỉ số & Cổ phiếu đại diện ngành ${activeSectorChartPreset.name}`
    : siteConfig.chartPresets.macro.subtitle;

  const isCustomSectorPreset =
    activeSectorChartPreset !== null &&
    !siteConfig.chartPresets.sectors.some((s) => s.id === activeSectorChartPreset.id);

  const selectedIndustry =
    siteConfig.industryFeeds.find((item) => item.id === selectedIndustryId) ??
    siteConfig.industryFeeds[0];

  const industryFeed = useIndustryFeed(selectedIndustry, isIndustryTab);
  const radarFeed = useRadarFeed();
  const radarItems = radarFeed.feed?.items ?? [];
  const mergedIndustryArticles = useMemo(
    () => mergeSectorNews(radarItems, industryFeed.articles, selectedIndustry),
    [radarItems, industryFeed.articles, selectedIndustry]
  );

  const openIndustryArchive = () => {
    const matchedRadar = radarItems
      .filter((it) => matchesIndustry(it, selectedIndustry))
      .map(radarItemToArchiveItem);
    const staticItems = industryFeed.articles.map((a) =>
      articleToArchiveItem(a, selectedIndustry.name)
    );
    setArchiveScope({
      title: `Ngành ${selectedIndustry.name}`,
      subtitle: selectedIndustry.tickers.join(' · '),
      items: [...matchedRadar, ...staticItems],
    });
  };

  const handleSelectTimeRange = (range: IndustryTimeRange) => {
    setIndustryTimeRange(range);
    setArchiveVisibleCount(INITIAL_ARCHIVE_VISIBLE);
  };

  const newsletterSignupUrl = new URL(siteConfig.ctaLinks.substackCard.signup);
  const newsletterActionUrl = `${newsletterSignupUrl.origin}${newsletterSignupUrl.pathname}`;
  const newsletterUtmEntries = Array.from(newsletterSignupUrl.searchParams.entries());

  const handleNewsletterSubmit = (event: FormEvent<HTMLFormElement>) => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      event.preventDefault();
      setEmailError('Vui lòng nhập email hợp lệ.');
      setEmailSubmitted(false);
      return;
    }
    setEmailError('');
    setEmailSubmitted(true);
  };

  // SECTION OR SEARCH FILTERED VIEW (in-place without reload)
  if (isFilteredView) {
    const isPillarCategory =
      !searchQuery.trim() && (activeSection === 'Vĩ mô' || activeSection === 'Cổ phiếu');

    const topicTags: string[] = (() => {
      if (!isPillarCategory) return [];
      const seen = new Set<string>();
      for (const item of filteredArticles) {
        if (activeSection === 'Cổ phiếu' && item.chartSymbol) {
          const ticker = item.chartSymbol.split('·')[0].trim().replace(/^[^:]+:/, '');
          if (ticker) seen.add(ticker);
        }
        const parts = item.kicker
          .split('·')
          .map((p) => p.trim())
          .filter((p) => p && p !== activeSection && p !== 'The Big Read');
        for (const p of parts) seen.add(p);
      }
      return Array.from(seen).slice(0, 6);
    })();

    const topicFilteredArticles =
      selectedTopicTag === 'ALL'
        ? filteredArticles
        : filteredArticles.filter((item) => {
            const haystack = `${item.kicker} ${item.chartSymbol ?? ''} ${item.title}`.toLowerCase();
            return haystack.includes(selectedTopicTag.toLowerCase());
          });

    const leadFiltered = topicFilteredArticles[0];
    const remainingFiltered = topicFilteredArticles.slice(1);

    const cyclicalRelatedArticles: FTArticle[] = (() => {
      if (!isPillarCategory) return [];
      const shownIds = new Set(topicFilteredArticles.map((a) => a.id));
      const byId = new Map(siteConfig.articles.map((a) => [a.id, a]));
      const collected: FTArticle[] = [];

      for (const item of filteredArticles) {
        for (const relId of item.relatedIds) {
          const found = byId.get(relId);
          if (found && !shownIds.has(found.id) && !collected.some((c) => c.id === found.id)) {
            collected.push(found);
          }
        }
      }

      if (collected.length < 3) {
        for (const candidate of siteConfig.articles) {
          if (collected.length >= 3) break;
          if (!shownIds.has(candidate.id) && !collected.some((c) => c.id === candidate.id)) {
            collected.push(candidate);
          }
        }
      }

      return collected.slice(0, 3);
    })();

    return (
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[#CCC1B7]">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#990F3D]">
              {searchQuery.trim() ? 'Kết quả tìm kiếm' : 'Chuyên mục HP News'}
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-3xl font-bold text-[#000000]">
              {searchQuery.trim()
                ? `Từ khóa: "${searchQuery.trim()}"`
                : activeSection}
            </h1>
            <p className="mt-1 text-xs text-[#66605C]">
              Hiển thị{' '}
              <span className="font-mono font-semibold text-[#33302E] tabular-nums">
                {topicFilteredArticles.length}
              </span>{' '}
              bài viết
              {activeSection !== 'Trang chủ' && searchQuery.trim()
                ? ` trong mục ${activeSection}`
                : ''}
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="archive-7d-tab"
              onClick={() => {
                const scopedRadar =
                  activeSection === 'Cổ phiếu'
                    ? radarItems.filter((it) => it.tickers.length > 0)
                    : radarItems;
                setArchiveScope({
                  title: searchQuery.trim()
                    ? `Kết quả: "${searchQuery.trim()}"`
                    : `Chuyên mục ${activeSection}`,
                  subtitle: 'Tín hiệu Radar & bài viết trong 7 ngày',
                  items: [
                    ...scopedRadar.map(radarItemToArchiveItem),
                    ...topicFilteredArticles.map((a) => articleToArchiveItem(a, activeSection)),
                  ],
                });
              }}
              className="min-h-[44px] lg:min-h-0 px-3.5 py-2 text-xs font-semibold text-[#0A5E66] bg-[#F7E8D8] hover:bg-[#0A5E66] hover:text-[#FFFFFF] border border-[#0A5E66] transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem thêm (7 ngày) →
            </button>
            <button
              type="button"
              onClick={onResetFilters}
              className="min-h-[44px] lg:min-h-0 px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              ← Quay lại Trang chủ
            </button>
          </div>
        </div>

        {isPillarCategory && topicTags.length > 0 && (
          <div
            role="group"
            aria-label={`Lọc nhanh theo chủ đề ${activeSection}`}
            className="mt-4 pb-4 border-b border-[#E6D9CE] flex items-center gap-2 overflow-x-auto ft-no-scrollbar"
          >
            <button
              type="button"
              aria-pressed={selectedTopicTag === 'ALL'}
              onClick={() => setSelectedTopicTag('ALL')}
              className={`shrink-0 whitespace-nowrap min-h-[44px] lg:min-h-0 px-3 lg:px-2.5 py-2 lg:py-1 text-xs transition-colors cursor-pointer border ${
                selectedTopicTag === 'ALL'
                  ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold'
                  : 'bg-[#FFF1E5] text-[#66605C] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#33302E] font-medium'
              }`}
            >
              Tất cả ({filteredArticles.length})
            </button>
            {topicTags.map((tag) => {
              const active = selectedTopicTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedTopicTag(tag)}
                  className={`shrink-0 whitespace-nowrap min-h-[44px] lg:min-h-0 px-3 lg:px-2.5 py-2 lg:py-1 text-xs transition-colors cursor-pointer border ${
                    active
                      ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold'
                      : 'bg-[#FFF1E5] text-[#66605C] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#33302E] font-medium'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 lg:pr-8 lg:border-r lg:border-[#E6D9CE]">
            {topicFilteredArticles.length === 0 ? (
              <div className="bg-[#F2DFCE] border border-[#CCC1B7] p-8 text-center">
                <p className="font-serif text-lg font-bold text-[#000000]">
                  Không tìm thấy bài viết phù hợp
                </p>
                <p className="mt-2 text-sm text-[#66605C]">
                  Hãy thử từ khóa ngắn gọn hơn hoặc quay lại toàn bộ trang nhất HP News.
                </p>
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="mt-5 px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] cursor-pointer"
                >
                  Xem toàn bộ Trang chủ
                </button>
              </div>
            ) : (
              <>
                {leadFiltered && (
                  <article className="pb-7 border-b border-[#E6D9CE]">
                    <ArticleTrigger
                      article={leadFiltered}
                      onOpenArticle={onOpenArticle}
                      className="group w-full text-left grid grid-cols-1 md:grid-cols-12 gap-6 items-start cursor-pointer"
                    >
                      <div className="md:col-span-6">
                        <p className="text-xs font-bold text-[#990F3D]">{leadFiltered.kicker}</p>
                        <h2 className="mt-2 font-serif text-2xl font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors text-balance line-clamp-3">
                          {leadFiltered.title}
                        </h2>
                        <p className="mt-3 text-sm leading-relaxed text-[#66605C] line-clamp-3">
                          {leadFiltered.summary}
                        </p>
                        <div className="mt-3 flex items-center gap-2 text-xs text-[#66605C]">
                          <time className="font-mono tabular-nums">{leadFiltered.date}</time>
                        </div>
                      </div>
                      <div className="md:col-span-6">
                        <EditorialMedia media={leadFiltered.imagePlaceholder} aspectClass="aspect-[16/10]" />
                      </div>
                    </ArticleTrigger>
                  </article>
                )}

                {remainingFiltered.length > 0 && (
                  <div className="divide-y divide-[#E6D9CE]">
                    {remainingFiltered.map((article) => (
                      <article key={article.id} className="py-5">
                        <ArticleTrigger
                          article={article}
                          onOpenArticle={onOpenArticle}
                          className="group w-full text-left flex flex-col sm:flex-row sm:items-start justify-between gap-4 cursor-pointer"
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-[#990F3D]">{article.kicker}</p>
                            <h3 className="mt-1.5 font-serif text-lg font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-2">
                              {article.title}
                            </h3>
                            <p className="mt-2 text-sm leading-relaxed text-[#66605C] line-clamp-2">
                              {article.summary}
                            </p>
                            <div className="mt-2.5 flex items-center gap-2 text-xs text-[#66605C]">
                              <time className="font-mono tabular-nums">{article.date}</time>
                            </div>
                          </div>
                          {article.imagePlaceholder.src && (
                            <div className="sm:w-36 shrink-0">
                              <EditorialMedia
                                media={article.imagePlaceholder}
                                aspectClass="aspect-[4/3]"
                              />
                            </div>
                          )}
                        </ArticleTrigger>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right Sidebar: Most Read */}
          <aside className="lg:col-span-4">
            <h2 className="font-serif text-lg font-bold text-[#000000] pb-3 border-b border-[#CCC1B7]">
              Đọc nhiều nhất
            </h2>
            <ol className="divide-y divide-[#E6D9CE]">
              {mostReadArticles.map((article, idx) => (
                <li key={article.id} className="py-3.5">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="group w-full text-left flex items-start gap-3.5 cursor-pointer"
                  >
                    <span className="font-serif text-2xl font-black leading-none text-[#990F3D] tabular-nums w-6 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#990F3D]">{article.kicker}</p>
                      <h3 className="mt-1 font-serif text-sm font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                        {article.title}
                      </h3>
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        {isPillarCategory && cyclicalRelatedArticles.length > 0 && (
          <div className="mt-10 pt-8 border-t border-[#CCC1B7]">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-6 border-b border-[#E6D9CE]">
              <h2 className="font-serif text-xl font-bold text-[#000000]">
                Bài phân tích liên quan theo chu kỳ
              </h2>
              <span className="text-xs font-mono text-[#66605C]">
                Đọc nối tiếp · {activeSection}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {cyclicalRelatedArticles.map((related) => (
                <article
                  key={related.id}
                  className="pb-5 border-b border-[#E6D9CE] min-w-0"
                >
                  <ArticleTrigger
                    article={related}
                    onOpenArticle={onOpenArticle}
                    className="group w-full text-left cursor-pointer"
                  >
                    <p className="text-[11px] font-bold text-[#990F3D] truncate">
                      {related.kicker}
                    </p>
                    <h3 className="mt-1.5 font-serif text-base font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-2">
                      {related.title}
                    </h3>
                    {related.summary && (
                      <p className="mt-2 text-xs leading-relaxed text-[#66605C] line-clamp-2">
                        {related.summary}
                      </p>
                    )}
                    {related.date && (
                      <time className="mt-2 block text-[11px] text-[#66605C] font-mono tabular-nums">
                        {related.date}
                      </time>
                    )}
                  </ArticleTrigger>
                </article>
              ))}
            </div>
          </div>
        )}
        <Archive7DaysDrawer
          scope={archiveScope}
          onClose={() => setArchiveScope(null)}
          onOpenArticle={onOpenArticle}
        />
      </section>
    );
  }

  // FULL 4-BAND FINANCIAL TIMES FRONT PAGE (TRANG CHỦ & NGÀNH)
  // Cột phải (Editor's Picks) đọc từ Substack trong /data/news.json (fallback siteConfig.editorsPicks)
  const editorsPicks = incomingEditorsPicks.slice(0, 3);

  const activeTimeOption =
    TIME_RANGE_OPTIONS.find((opt) => opt.id === industryTimeRange) ??
    TIME_RANGE_OPTIONS[0];

  const filteredIndustryArticles = (() => {
    if (!isIndustryTab) return [];
    const hasLiveRadarItems = mergedIndustryArticles.some((a) => a.id.startsWith('radar-'));
    if (industryFeed.isFallback && !hasLiveRadarItems) {
      return mergedIndustryArticles.slice(0, 3);
    }

    let list = mergedIndustryArticles;

    if (industryTimeRange !== '180d') {
      const cutoffMs = Date.now() - activeTimeOption.days * 24 * 60 * 60 * 1000;
      list = list.filter(
        (article) =>
          typeof article.publishedAt === 'number' && article.publishedAt >= cutoffMs
      );
    }

    return list;
  })();

  const heroIndustryArticles = isIndustryTab
    ? filteredIndustryArticles.slice(0, HERO_INDUSTRY_LIMIT)
    : [];

  const archiveIndustryArticles = isIndustryTab
    ? filteredIndustryArticles.slice(HERO_INDUSTRY_LIMIT)
    : [];

  const visibleArchiveArticles = isIndustryTab
    ? archiveIndustryArticles.slice(0, archiveVisibleCount)
    : [];

  const remainingIndustryCount = isIndustryTab
    ? Math.max(0, archiveIndustryArticles.length - visibleArchiveArticles.length)
    : 0;

  const activeLeadArticle: FTArticle | undefined = isIndustryTab
    ? heroIndustryArticles[0]
    : leadArticle;

  const leadRelatedArticles: FTArticle[] = isIndustryTab
    ? heroIndustryArticles.slice(1, HERO_INDUSTRY_LIMIT)
    : leftSubArticles.slice(0, 2);

  const heroUsedIds = new Set<string>([
    ...(activeLeadArticle ? [activeLeadArticle.id] : []),
    bigReadArticle.id,
    ...leadRelatedArticles.map((a) => a.id),
    ...editorsPicks.map((a) => a.id),
  ]);

  const topStories = (() => {
    const picked: FTArticle[] = [];
    const seenImages = new Set<string>();
    const candidates = siteConfig.fallbackArticles.filter((a) => !heroUsedIds.has(a.id));

    for (const candidate of candidates) {
      if (picked.length >= 3) break;
      const imgSrc = candidate.imagePlaceholder.src?.trim();
      if (imgSrc && seenImages.has(imgSrc)) continue;
      if (imgSrc) seenImages.add(imgSrc);
      picked.push(candidate);
    }

    return picked;
  })();

  const chartSpotlights = siteConfig.fallbackArticles
    .filter((a) => a.isChartSpotlight)
    .slice(0, 4);

  const dedupedMostRead = (() => {
    const primary = mostReadArticles.filter((a) => !heroUsedIds.has(a.id));
    const usedMostReadIds = new Set(primary.map((a) => a.id));
    if (primary.length >= 5) return primary.slice(0, 5);

    const extras = siteConfig.articles.filter(
      (a) => !heroUsedIds.has(a.id) && !usedMostReadIds.has(a.id)
    );
    return [...primary, ...extras].slice(0, 5);
  })();

  return (
    <div>
      {/* THANH PHỤ SIÊU GỌN KHI ĐANG XEM 1 NGÀNH CỤ THỂ */}
      {isIndustryTab && (
        <section
          aria-label="Thông tin ngành và bộ lọc thời gian"
          className="border-b border-[#CCC1B7] bg-[#FFF1E5]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="font-serif font-bold text-sm text-[#000000] whitespace-nowrap shrink-0">
                {selectedIndustry.name}
              </span>
              <span className="text-[#CCC1B7] shrink-0" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-mono text-[#66605C] truncate">
                {selectedIndustry.tickers.join(' · ')}
              </span>
            </div>

            <div
              role="group"
              aria-label="Lọc theo khoảng thời gian"
              className="flex items-center gap-2 overflow-x-auto overscroll-x-contain ft-no-scrollbar max-w-full shrink-0"
            >
              {TIME_RANGE_OPTIONS.map((option) => {
                const active = option.id === industryTimeRange;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectTimeRange(option.id)}
                    className={`shrink-0 whitespace-nowrap min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 inline-flex items-center justify-center px-3 lg:px-2.5 py-2 lg:py-1 text-[11px] transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold'
                        : 'bg-[#FFF1E5] text-[#66605C] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#33302E] font-medium'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
              <button
                type="button"
                data-testid="archive-7d-industry-bar"
                onClick={openIndustryArchive}
                className="shrink-0 whitespace-nowrap min-h-[44px] lg:min-h-0 inline-flex items-center justify-center px-3 lg:px-2.5 py-2 lg:py-1 text-[11px] font-semibold bg-[#F7E8D8] text-[#0A5E66] border border-[#0A5E66] hover:bg-[#0A5E66] hover:text-[#FFFFFF] transition-colors cursor-pointer"
              >
                Xem thêm (7 ngày) →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          BAND 1 — HERO 3 CỘT BẤT ĐỐI XỨNG (4 - 5 - 3)
          Mobile order: Big Read -> Lead -> Editor's Picks (riêng tab Ngành: Tin ngành -> Big Read -> Editor's Picks)
          ===================================================================== */}
      <section aria-label="Tin tiêu điểm trang nhất" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 ft-dotted-divider">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-y-0">
          {/* LEFT COLUMN (4 cols on Desktop): Lead Story + tối đa 3 tin phụ (tổng 4 tin cân bằng chiều cao) */}
          <div
            className={`${
              isIndustryTab ? 'order-1' : 'order-2'
            } lg:order-1 lg:col-span-4 lg:pr-6 lg:border-r lg:border-[#E6D9CE] flex flex-col justify-between min-w-0`}
          >
            <div>
              {isIndustryTab && industryFeed.isLoading && (
                <div
                  aria-label="Đang tải bản tin ngành"
                  className="space-y-4 min-h-[583px]"
                >
                  <div className="pb-5 border-b border-[#E6D9CE] space-y-2.5 animate-pulse">
                    <div className="h-3 w-24 bg-[#F2E5D5]" />
                    <div className="h-7 w-full bg-[#F2E5D5]" />
                    <div className="h-7 w-4/5 bg-[#F2E5D5]" />
                    <div className="h-3.5 w-full bg-[#F2E5D5]" />
                    <div className="h-3 w-20 bg-[#F2E5D5]" />
                  </div>
                  {[0, 1, 2].map((skeletonIdx) => (
                    <div
                      key={skeletonIdx}
                      className="py-3 border-b border-[#E6D9CE] last:border-b-0 space-y-2 animate-pulse"
                    >
                      <div className="h-3 w-20 bg-[#F2E5D5]" />
                      <div className="h-4 w-full bg-[#F2E5D5]" />
                      <div className="h-4 w-3/4 bg-[#F2E5D5]" />
                      <div className="h-3 w-16 bg-[#F2E5D5]" />
                    </div>
                  ))}
                </div>
              )}

              {isIndustryTab && !industryFeed.isLoading && industryFeed.notice && (
                <p className="mb-3 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#66605C] bg-[#F2DFCE]/75 border border-[#CCC1B7]">
                  {industryFeed.notice}
                </p>
              )}

              {isIndustryTab &&
                !industryFeed.isLoading &&
                !industryFeed.isFallback &&
                !activeLeadArticle && (
                  <div className="p-4 bg-[#F2DFCE]/75 border border-[#CCC1B7]">
                    <p className="text-xs leading-relaxed text-[#66605C]">
                      Không có bản tin trong{' '}
                      <span className="font-semibold text-[#33302E]">
                        {activeTimeOption.shortLabel}
                      </span>{' '}
                      cho ngành{' '}
                      <span className="font-semibold text-[#33302E]">{selectedIndustry.name}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleSelectTimeRange('180d')}
                      className="mt-2.5 px-3 py-1.5 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors cursor-pointer"
                    >
                      Xem tất cả ({industryFeed.liveCount} bài · 6 tháng)
                    </button>
                  </div>
                )}

              {!(isIndustryTab && industryFeed.isLoading) && activeLeadArticle && (() => {
                const isLeadRead =
                  isIndustryTab && readArticleIds.has(activeLeadArticle.id);
                return (
                  <article className="pb-5 border-b border-[#E6D9CE]">
                    <ArticleTrigger
                      article={activeLeadArticle}
                      onOpenArticle={onOpenArticle}
                      onBeforeOpen={isIndustryTab ? markIndustryArticleRead : undefined}
                      className="group w-full text-left cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                          {activeLeadArticle.kicker}
                        </p>
                        {isLeadRead && (
                          <span className="text-[10px] font-mono font-medium text-[#7A7269] border border-[#CCC1B7] px-1.5 py-0.5 leading-none shrink-0">
                            Đã xem
                          </span>
                        )}
                      </div>
                      <h1
                        className={`mt-2 font-serif text-2xl sm:text-[28px] leading-[1.22] group-hover:text-[#66605C] transition-colors text-balance line-clamp-3 ${
                          isLeadRead
                            ? 'font-semibold text-[#57514D]'
                            : 'font-bold text-[#000000]'
                        }`}
                      >
                        {activeLeadArticle.title}
                      </h1>
                      {activeLeadArticle.summary && (
                        <p className="mt-3 text-sm leading-relaxed text-[#66605C] line-clamp-3">
                          {activeLeadArticle.summary}
                        </p>
                      )}
                      <div className="mt-3 flex items-center gap-2 text-xs text-[#66605C]">
                        <time className="font-mono tabular-nums">{activeLeadArticle.date}</time>
                      </div>
                    </ArticleTrigger>
                  </article>
                );
              })()}
            </div>

            {/* Related Stories / Tối đa 3 bản tin ngành bên dưới tin chính */}
            {!(isIndustryTab && industryFeed.isLoading) && leadRelatedArticles.length > 0 && (
              <div className="divide-y divide-[#E6D9CE] pt-1">
                {leadRelatedArticles.map((related) => {
                  const isRelatedRead =
                    isIndustryTab && readArticleIds.has(related.id);
                  return (
                    <article key={related.id} className="py-4 last:pb-0">
                      <ArticleTrigger
                        article={related}
                        onOpenArticle={onOpenArticle}
                        onBeforeOpen={isIndustryTab ? markIndustryArticleRead : undefined}
                        className="group w-full text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-bold text-[#990F3D]">{related.kicker}</p>
                          {isRelatedRead && (
                            <span className="text-[10px] font-mono font-medium text-[#7A7269] border border-[#CCC1B7] px-1.5 py-0.5 leading-none shrink-0">
                              Đã xem
                            </span>
                          )}
                        </div>
                        <h2
                          className={`mt-1 font-serif text-[15px] leading-snug group-hover:text-[#66605C] transition-colors line-clamp-2 ${
                            isRelatedRead
                              ? 'font-medium text-[#57514D]'
                              : 'font-bold text-[#000000]'
                          }`}
                        >
                          {related.title}
                        </h2>
                        {related.summary && (
                          <p className="mt-1.5 text-xs leading-relaxed text-[#66605C] line-clamp-2">
                            {related.summary}
                          </p>
                        )}
                        {related.date && (
                          <time className="mt-1.5 block text-[11px] text-[#66605C] font-mono tabular-nums">
                            {related.date}
                          </time>
                        )}
                      </ArticleTrigger>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* CENTER COLUMN (5 cols on Desktop): The Big Read (#F2DFCE) */}
          <div
            className={`${
              isIndustryTab ? 'order-2' : 'order-1'
            } lg:order-2 lg:col-span-5 lg:px-6 lg:border-r lg:border-[#E6D9CE]`}
          >
            <article className="h-full flex flex-col border border-[#CCC1B7] bg-[#F2DFCE]">
              <ArticleTrigger
                article={bigReadArticle}
                onOpenArticle={onOpenArticle}
                className="group w-full h-full text-left flex flex-col cursor-pointer"
              >
                <EditorialMedia
                  media={bigReadArticle.imagePlaceholder}
                  aspectClass="aspect-[16/10]"
                />
                <div className="p-5 sm:p-6 border-t border-[#CCC1B7] flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                      {bigReadArticle.kicker}
                    </p>
                    <h2 className="mt-2 font-serif text-xl sm:text-2xl font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors text-balance line-clamp-3">
                      {bigReadArticle.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-[#66605C] line-clamp-3">
                      {bigReadArticle.summary}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#CCC1B7]/80 flex items-center justify-end text-xs text-[#66605C]">
                    <time className="font-mono tabular-nums">
                      {bigReadArticle.date}
                    </time>
                  </div>
                </div>
              </ArticleTrigger>
            </article>
          </div>

          {/* RIGHT COLUMN (3 cols on Desktop, 3rd on Mobile): Editor's Picks */}
          <div className="order-3 lg:order-3 lg:col-span-3 lg:pl-6 flex flex-col">
            <div className="pb-3 border-b border-[#CCC1B7] flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-base font-bold text-[#000000]">
                Editor&apos;s Picks
              </h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  data-testid="archive-7d-hero"
                  onClick={() =>
                    setArchiveScope({
                      title: isIndustryTab
                        ? `Ngành ${selectedIndustry.name}`
                        : 'Tiêu điểm & Góc nhìn (7 ngày)',
                      items: [
                        ...radarItems.map(radarItemToArchiveItem),
                        ...editorsPicks.map((a) => articleToArchiveItem(a, 'Góc nhìn')),
                      ],
                    })
                  }
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#990F3D] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Xem thêm (7 ngày) →
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSection('Góc nhìn')}
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer"
                >
                  Góc nhìn →
                </button>
              </div>
            </div>

            {editorsPicks[0] && (
              <div className="mt-4 pb-4 border-b border-[#E6D9CE]">
                <ArticleTrigger
                  article={editorsPicks[0]}
                  onOpenArticle={onOpenArticle}
                  className="group w-full text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-14 h-14 shrink-0 overflow-hidden border border-[#CCC1B7]">
                      <EditorialMedia
                        media={editorsPicks[0].imagePlaceholder}
                        aspectClass="aspect-square"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#990F3D]">
                        {editorsPicks[0].kicker}
                      </p>
                    </div>
                  </div>
                  <h3 className="font-serif text-base font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-3">
                    {editorsPicks[0].title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#66605C] line-clamp-3">
                    {editorsPicks[0].summary}
                  </p>
                  {editorsPicks[0].date && (
                    <time className="mt-2 block text-xs text-[#66605C] font-mono tabular-nums">
                      {editorsPicks[0].date}
                    </time>
                  )}
                </ArticleTrigger>
              </div>
            )}

            <div className="divide-y divide-[#E6D9CE]">
              {editorsPicks.slice(1).map((pick) => (
                <article key={pick.id} className="py-4 last:pb-0">
                  <ArticleTrigger
                    article={pick}
                    onOpenArticle={onOpenArticle}
                    className="group w-full text-left cursor-pointer"
                  >
                    <p className="text-[11px] font-bold text-[#990F3D]">{pick.kicker}</p>
                    <h3 className="mt-1 font-serif text-[14.5px] font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-3">
                      {pick.title}
                    </h3>
                    <time className="mt-1.5 block text-xs text-[#66605C] font-mono tabular-nums">
                      {pick.date}
                    </time>
                  </ArticleTrigger>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* KHO LƯU TRỮ BẢN TIN NGÀNH (6 THÁNG) — DÀN RỘNG 3 CỘT DESKTOP / 1 CỘT MOBILE */}
      {isIndustryTab && industryFeed.isLoading && (
        <section
          aria-label="Đang tải Kho Lưu Trữ Bản Tin Ngành"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 ft-dotted-divider"
        >
          <div className="pb-4 mb-6 border-b border-[#CCC1B7] flex items-center justify-between gap-2 animate-pulse">
            <div className="h-6 w-64 bg-[#F2E5D5]" />
            <div className="h-4 w-32 bg-[#F2E5D5]" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="pb-5 border-b border-[#E6D9CE] space-y-2 animate-pulse"
              >
                <div className="h-3 w-24 bg-[#F2E5D5]" />
                <div className="h-5 w-full bg-[#F2E5D5]" />
                <div className="h-5 w-4/5 bg-[#F2E5D5]" />
                <div className="h-3 w-16 bg-[#F2E5D5]" />
              </div>
            ))}
          </div>
        </section>
      )}

      {isIndustryTab && !industryFeed.isLoading && visibleArchiveArticles.length > 0 && (
        <section
          aria-label="Kho Lưu Trữ Bản Tin Ngành (6 Tháng)"
          className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 ft-dotted-divider"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-6 border-b border-[#CCC1B7]">
            <h2 className="font-serif text-xl font-bold text-[#000000]">
              Kho Lưu Trữ Bản Tin Ngành (6 Tháng)
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono text-[#66605C] tabular-nums">
                {selectedIndustry.name} · {archiveIndustryArticles.length} bản tin cũ hơn
              </span>
              <button
                type="button"
                data-testid="archive-7d-industry-section"
                onClick={openIndustryArchive}
                className="min-h-[40px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer whitespace-nowrap"
              >
                Xem thêm (7 ngày) →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
            {visibleArchiveArticles.map((article) => {
              const isRead = readArticleIds.has(article.id);
              return (
                <article
                  key={article.id}
                  className="pb-5 border-b border-[#E6D9CE] min-w-0"
                >
                  <ArticleTrigger
                    article={article}
                    onOpenArticle={onOpenArticle}
                    onBeforeOpen={markIndustryArticleRead}
                    className="group w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-[#990F3D] truncate">
                        {article.kicker}
                      </p>
                      {isRead && (
                        <span className="text-[10px] font-mono font-medium text-[#7A7269] border border-[#CCC1B7] px-1.5 py-0.5 leading-none shrink-0">
                          Đã xem
                        </span>
                      )}
                    </div>
                    <h3
                      className={`mt-1.5 font-serif text-base leading-snug group-hover:text-[#66605C] transition-colors line-clamp-2 ${
                        isRead
                          ? 'font-medium text-[#57514D]'
                          : 'font-bold text-[#000000]'
                      }`}
                    >
                      {article.title}
                    </h3>
                    {article.summary && (
                      <p className="mt-2 text-xs leading-relaxed text-[#66605C] line-clamp-2">
                        {article.summary}
                      </p>
                    )}
                    {article.date && (
                      <time className="mt-2 block text-[11px] text-[#66605C] font-mono tabular-nums">
                        {article.date}
                      </time>
                    )}
                  </ArticleTrigger>
                </article>
              );
            })}
          </div>

          {remainingIndustryCount > 0 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() =>
                  setArchiveVisibleCount((prev) => prev + INDUSTRY_LOAD_MORE_STEP)
                }
                className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 text-xs font-semibold bg-[#F2DFCE] hover:bg-[#262A33] text-[#262A33] hover:text-[#FFFFFF] border border-[#CCC1B7] hover:border-[#262A33] transition-colors cursor-pointer"
              >
                Xem thêm bản tin cũ hơn (còn {remainingIndustryCount} bài)
              </button>
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          BAND 2 — TOP STORIES & ĐỌC NHIỀU NHẤT (LƯỚI 4 CỘT)
          ===================================================================== */}
      <section aria-label="Tin nổi bật và Đọc nhiều nhất" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 ft-dotted-divider">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-6 border-b border-[#CCC1B7]">
          <h2 className="font-serif text-xl font-bold text-[#000000]">
            Top Stories &amp; Phân tích Ngành
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-testid="archive-7d-sector"
              onClick={() =>
                setArchiveScope({
                  title: 'Top Stories & Tin Ngành (7 ngày)',
                  subtitle: 'Tổng hợp tín hiệu ngành & bài phân tích',
                  items: [
                    ...radarItems.map(radarItemToArchiveItem),
                    ...topStories.map((a) => articleToArchiveItem(a, 'Ngành')),
                  ],
                })
              }
              className="min-h-[44px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#990F3D] hover:underline cursor-pointer whitespace-nowrap"
            >
              Xem thêm (7 ngày) →
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('Ngành')}
              className="min-h-[44px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer whitespace-nowrap"
            >
              Xem chuyên mục Ngành →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 lg:gap-x-0 lg:gap-y-0">
          {/* 3 Columns of Top Stories */}
          {topStories.map((story) => (
            <article
              key={story.id}
              className="lg:px-6 lg:first:pl-0 lg:border-r lg:border-[#E6D9CE]"
            >
              <button
                type="button"
                onClick={() => onOpenArticle(story.id)}
                className="group w-full text-left flex flex-col cursor-pointer"
              >
                <EditorialMedia media={story.imagePlaceholder} aspectClass="aspect-[4/3]" />
                <p className="mt-3 text-xs font-bold text-[#990F3D]">{story.kicker}</p>
                <h3 className="mt-1.5 font-serif text-lg font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                  {story.title}
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#66605C] line-clamp-3">
                  {story.summary}
                </p>
                <div className="mt-3 flex items-center gap-2 text-xs text-[#66605C]">
                  <time className="font-mono tabular-nums">{story.date}</time>
                </div>
              </button>
            </article>
          ))}

          {/* 4th Column: Most Read (1-5) */}
          <aside className="lg:pl-6">
            <h3 className="font-serif text-base font-bold text-[#000000] pb-2.5 border-b border-[#CCC1B7]">
              Đọc nhiều nhất
            </h3>
            <ol className="divide-y divide-[#E6D9CE]">
              {dedupedMostRead.map((article, idx) => (
                <li key={article.id} className="py-3 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onOpenArticle(article.id)}
                    className="group w-full text-left flex items-start gap-3 cursor-pointer"
                  >
                    <span className="font-serif text-2xl font-black leading-none text-[#990F3D] tabular-nums w-6 shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#990F3D]">{article.kicker}</p>
                      <h4 className="mt-0.5 font-serif text-[13.5px] font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                        {article.title}
                      </h4>
                    </div>
                  </button>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      {/* =====================================================================
          BAND 3 — BIỂU ĐỒ CHUYÊN SÂU & NHỊP ĐẬP THỊ TRƯỜNG (DARK STRIP #262A33)
          ===================================================================== */}
      <section
        aria-label="Biểu đồ và phân tích TradingView chuyên sâu"
        className="w-full bg-[#262A33] text-[#FFFFFF] py-10 sm:py-12 border-y border-[#51555C] overflow-x-clip"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#CCCCCC]/35">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wider text-[#96CC28] inline-flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Biểu đồ &amp; Dữ liệu TradingView</span>
              </p>
              <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#FFFFFF]">
                Biểu Đồ Chuyên Sâu &amp; Nhịp Đập Thị Trường
              </h2>
              <p
                data-chart-subtitle
                className="mt-1 text-xs sm:text-sm text-[#CCCCCC]"
              >
                {chartSectionSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {activeSectorChartPreset && (
                <button
                  type="button"
                  onClick={() => setChartSectorId(null)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] border border-[#CCCCCC]/50 hover:border-[#FFFFFF] hover:bg-[#FFFFFF]/10 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Quay lại Vĩ mô</span>
                </button>
              )}
              <button
                type="button"
                data-testid="archive-7d-charts"
                onClick={() =>
                  setArchiveScope({
                    title: 'Nhịp Đập Thị Trường & Biểu Đồ (7 ngày)',
                    subtitle: 'Tín hiệu cổ phiếu & vĩ mô trong 7 ngày gần nhất',
                    items: radarItems.map(radarItemToArchiveItem),
                  })
                }
                className="min-h-[36px] px-3 py-1.5 inline-flex items-center text-xs font-semibold text-[#262A33] bg-[#96CC28] hover:bg-[#AEE044] transition-colors cursor-pointer whitespace-nowrap"
              >
                Xem thêm (7 ngày) →
              </button>
              <button
                type="button"
                onClick={() => onSelectSection('Cổ phiếu')}
                className="text-xs font-semibold text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
              >
                Xem chuyên mục Cổ phiếu →
              </button>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Chọn nhóm biểu đồ vĩ mô hoặc ngành"
            className="mt-4 flex items-center gap-2 overflow-x-auto overscroll-x-contain ft-no-scrollbar max-w-full pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!activeSectorChartPreset}
              onClick={() => setChartSectorId(null)}
              className={`shrink-0 whitespace-nowrap min-h-[36px] px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                !activeSectorChartPreset
                  ? 'bg-[#FFFFFF] text-[#262A33] border-[#FFFFFF] font-semibold'
                  : 'bg-transparent text-[#CCCCCC] border-[#51555C] hover:border-[#CCCCCC] hover:text-[#FFFFFF] font-medium'
              }`}
            >
              {siteConfig.chartPresets.macro.label}
            </button>

            {isCustomSectorPreset && activeSectorChartPreset && (
              <button
                type="button"
                role="tab"
                aria-selected
                onClick={() => setChartSectorId(activeSectorChartPreset.id)}
                className="shrink-0 whitespace-nowrap min-h-[36px] px-3 py-1.5 text-xs border bg-[#FFFFFF] text-[#262A33] border-[#FFFFFF] font-semibold cursor-pointer"
              >
                {activeSectorChartPreset.name}
              </button>
            )}

            {siteConfig.chartPresets.sectors.map((sector) => {
              const isSelected = activeSectorChartPreset?.id === sector.id;
              return (
                <button
                  key={sector.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setChartSectorId(sector.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[36px] px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#FFFFFF] text-[#262A33] border-[#FFFFFF] font-semibold'
                      : 'bg-transparent text-[#CCCCCC] border-[#51555C] hover:border-[#CCCCCC] hover:text-[#FFFFFF] font-medium'
                  }`}
                >
                  {sector.name}
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-6 lg:gap-x-0 lg:gap-y-0">
            {activeChartItems.map((item) => {
              const chartLink = buildTrackedUrl(
                `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(item.symbol)}`,
                {
                  medium: 'chart_strip',
                  campaign: activeSectorChartPreset ? 'sector_pulse' : 'macro_pulse',
                  content: `chart_${item.symbol.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
                }
              );

              return (
                <article
                  key={item.symbol}
                  className="pb-6 border-b border-[#51555C] last:pb-0 last:border-b-0 sm:pb-0 sm:border-b-0 lg:px-5 lg:first:pl-0 lg:last:pr-0 lg:border-r lg:last:border-r-0 lg:border-[#CCCCCC]/30 flex flex-col justify-between min-w-0"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="mb-2.5 min-w-0">
                      <div className="flex items-baseline justify-between gap-2 min-w-0">
                        <h3 className="font-serif text-[15px] font-bold leading-snug text-[#FFFFFF] truncate">
                          {item.label}
                        </h3>
                        <span className="font-mono text-[10.5px] text-[#A8AAAD] shrink-0 tabular-nums">
                          {item.symbol}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#A8AAAD] truncate">
                        {item.subtitle}
                      </p>
                    </div>

                    <TradingViewMiniChart
                      symbol={item.symbol}
                      title={item.label}
                      dateRange={item.dateRange}
                    />
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#51555C] flex items-center justify-between gap-2 text-[11px] text-[#A8AAAD]">
                    <span>Dữ liệu hằng ngày · TradingView</span>
                    <a
                      href={chartLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#FFFFFF] font-semibold hover:underline whitespace-nowrap inline-flex items-center gap-1"
                    >
                      <span>Mở biểu đồ →</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <LivePolicyRadarSection radarState={radarFeed} onOpenArchive7Days={setArchiveScope} />

      {/* =====================================================================
          BAND 4 — CỔ PHIẾU HẠT NHÂN TRONG NGÀY & HỘP ĐĂNG KÝ BẢN TIN (LƯỚI 4 CỘT)
          ===================================================================== */}
      <section aria-label="Cổ phiếu hạt nhân trong ngày và Đăng ký bản tin" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-6 border-b border-[#CCC1B7]">
          <h2 className="font-serif text-xl font-bold text-[#000000]">
            Tình Hình Cổ Phiếu Hạt Nhân Trong Ngày &amp; Bản Tin Cuối Tuần
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-mono text-[#66605C]">
              16 mã hạt nhân · 4 ngành chính sách
            </span>
            <button
              type="button"
              data-testid="archive-7d-band4"
              onClick={() =>
                setArchiveScope({
                  title: 'Cổ Phiếu Hạt Nhân Trong Ngày (7 ngày)',
                  subtitle: '16 mã hạt nhân · 4 ngành chính sách',
                  items: radarItems
                    .filter((it) => it.tickers.length > 0)
                    .map(radarItemToArchiveItem),
                })
              }
              className="min-h-[40px] lg:min-h-0 inline-flex items-center text-xs font-semibold text-[#990F3D] hover:underline cursor-pointer whitespace-nowrap"
            >
              Xem thêm (7 ngày) →
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-x-8 gap-y-8 lg:gap-x-0 lg:gap-y-0">
          {/* 3 Columns: Daily Stock Pulse (TradingView Quotes + Radar Signals) */}
          <DailyStockPulseSection
            radarState={radarFeed}
            onSelectSection={onSelectSection}
            onOpenArchive7Days={setArchiveScope}
          />

          {/* 4th Column: Sunday 08:00 Newsletter Signup Box (#F2DFCE, border #CCC1B7) */}
          <aside className="lg:pl-6">
            <div className="h-full bg-[#F2DFCE] border border-[#CCC1B7] p-5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                  Bản tin Định kỳ · Substack
                </p>
                <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-[#000000]">
                  Đăng ký Bản tin 08:00 Chủ Nhật
                </h3>
                <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#66605C]">
                  Tổng hợp cô đọng dữ liệu vĩ mô, chu kỳ ngành và danh sách theo dõi tuần từ{' '}
                  {siteConfig.brand.name}.
                </p>

                <form
                  action={newsletterActionUrl}
                  method="GET"
                  target="_blank"
                  onSubmit={handleNewsletterSubmit}
                  noValidate
                  className="mt-4 space-y-2.5"
                >
                  {newsletterUtmEntries.map(([key, value]) => (
                    <input key={key} type="hidden" name={key} value={value} />
                  ))}
                  <label htmlFor="band4-newsletter-email" className="sr-only">
                    Địa chỉ email nhận bản tin
                  </label>
                  <input
                    id="band4-newsletter-email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                      if (emailSubmitted) setEmailSubmitted(false);
                    }}
                    placeholder="Nhập email của bạn..."
                    className="w-full min-w-0 h-10 px-3 bg-[#FFFFFF] border border-[#CCC1B7] text-sm text-[#33302E] placeholder:text-[#66605C]/75 focus:border-[#0A5E66]"
                  />
                  {emailError && (
                    <p className="text-xs font-semibold text-[#990F3D]">{emailError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors cursor-pointer text-center"
                  >
                    Đăng ký Bản tin Chủ Nhật
                  </button>
                </form>

                {emailSubmitted && (
                  <div className="mt-3 p-3 bg-[#FFF1E5] border border-[#CCC1B7]">
                    <p className="text-xs leading-relaxed text-[#33302E]">
                      Đang mở Substack để hoàn tất đăng ký bản tin:
                    </p>
                    <a
                      href={siteConfig.ctaLinks.substackCard.signup}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#0A5E66] hover:underline"
                    >
                      <span>Mở Substack HP News</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#CCC1B7] flex items-center justify-between text-xs">
                <a
                  href={siteConfig.ctaLinks.substackCard.signup}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 font-semibold text-[#0A5E66] hover:underline"
                >
                  <span>Đọc trên Substack</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <span className="text-[#66605C]">Miễn phí</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
      <Archive7DaysDrawer
        scope={archiveScope}
        onClose={() => setArchiveScope(null)}
        onOpenArticle={onOpenArticle}
      />
    </div>
  );
}
