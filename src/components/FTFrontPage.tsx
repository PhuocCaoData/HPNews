import { type FormEvent, type ReactNode, useEffect, useState } from 'react';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import {
  siteConfig,
  type FTArticle,
  type NavSection,
} from '../config/siteConfig';
import { useIndustryFeed } from '../hooks/useIndustryFeed';
import { EditorialMedia } from './EditorialMedia';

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

const INITIAL_INDUSTRY_VISIBLE = 8;
const INDUSTRY_LOAD_MORE_STEP = 10;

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
  className,
  children,
}: {
  article: FTArticle;
  onOpenArticle: (articleId: string) => void;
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
        className={anchorClass}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={() => onOpenArticle(article.id)}
      className={className}
    >
      {children}
    </button>
  );
}

function ChartMiniGraphic({
  variant,
  isPositive,
}: {
  variant: number;
  isPositive: boolean;
}) {
  const upPaths = [
    'M 4 50 L 30 43 L 58 46 L 86 31 L 116 34 L 146 20 L 172 23 L 196 11',
    'M 4 46 L 34 39 L 64 41 L 96 29 L 128 21 L 158 25 L 196 13',
  ];
  const downPaths = [
    'M 4 14 L 32 20 L 60 17 L 90 31 L 120 27 L 152 40 L 176 37 L 196 48',
    'M 4 18 L 36 24 L 68 21 L 98 34 L 130 30 L 160 42 L 196 46',
  ];

  const pool = isPositive ? upPaths : downPaths;
  const strokePath = pool[variant % pool.length];
  const strokeColor = isPositive ? '#96CC28' : '#FF767C';
  const endY = isPositive
    ? variant % 2 === 0
      ? 11
      : 13
    : variant % 2 === 0
      ? 48
      : 46;

  return (
    <svg
      viewBox="0 0 200 60"
      className="w-full h-24 bg-[#1E222A] border border-[#51555C] p-2"
      aria-hidden="true"
    >
      <line x1="0" y1="15" x2="200" y2="15" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />
      <line x1="0" y1="30" x2="200" y2="30" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />
      <line x1="0" y1="45" x2="200" y2="45" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />
      <path
        d={strokePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="196" cy={endY} r="3" fill={strokeColor} />
    </svg>
  );
}

function formatSignedPercent(changePercent: number): string {
  const sign = changePercent > 0 ? '+' : '';
  return `${sign}${changePercent.toFixed(2).replace('.', ',')}%`;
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
  const [industryVisibleCount, setIndustryVisibleCount] = useState(
    INITIAL_INDUSTRY_VISIBLE
  );

  useEffect(() => {
    setIndustryTimeRange('180d');
    setIndustryVisibleCount(INITIAL_INDUSTRY_VISIBLE);
  }, [selectedIndustryId]);

  const isIndustryTab = activeSection === 'Ngành' && searchQuery.trim().length === 0;
  const isFilteredView =
    (activeSection !== 'Trang chủ' && activeSection !== 'Ngành') ||
    searchQuery.trim().length > 0;

  const selectedIndustry =
    siteConfig.industryFeeds.find((item) => item.id === selectedIndustryId) ??
    siteConfig.industryFeeds[0];

  const industryFeed = useIndustryFeed(selectedIndustry, isIndustryTab);

  const handleSelectTimeRange = (range: IndustryTimeRange) => {
    setIndustryTimeRange(range);
    setIndustryVisibleCount(INITIAL_INDUSTRY_VISIBLE);
  };

  const newsletterActionUrl = siteConfig.navLinks.newsletter.url.split('?')[0];
  const newsletterUtmEntries = Array.from(
    new URLSearchParams(siteConfig.defaultUtm).entries()
  );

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
    const leadFiltered = filteredArticles[0];
    const remainingFiltered = filteredArticles.slice(1);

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
                {filteredArticles.length}
              </span>{' '}
              bài viết
              {activeSection !== 'Trang chủ' && searchQuery.trim()
                ? ` trong mục ${activeSection}`
                : ''}
              .
            </p>
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            ← Quay lại Trang chủ
          </button>
        </div>

        <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 lg:pr-8 lg:border-r lg:border-[#E6D9CE]">
            {filteredArticles.length === 0 ? (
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
    if (industryFeed.isFallback) {
      return industryFeed.articles.slice(0, 3);
    }

    let list = industryFeed.articles;

    if (industryTimeRange !== '180d') {
      const cutoffMs = Date.now() - activeTimeOption.days * 24 * 60 * 60 * 1000;
      list = list.filter(
        (article) =>
          typeof article.publishedAt === 'number' && article.publishedAt >= cutoffMs
      );
    }

    return list;
  })();

  const visibleIndustryArticles = isIndustryTab
    ? filteredIndustryArticles.slice(0, industryVisibleCount)
    : [];

  const remainingIndustryCount = isIndustryTab
    ? Math.max(0, filteredIndustryArticles.length - visibleIndustryArticles.length)
    : 0;

  const activeLeadArticle: FTArticle | undefined = isIndustryTab
    ? visibleIndustryArticles[0]
    : leadArticle;

  const leadRelatedArticles: FTArticle[] = isIndustryTab
    ? visibleIndustryArticles.slice(1)
    : leftSubArticles.slice(0, 2);

  const heroUsedIds = new Set<string>([
    ...(activeLeadArticle ? [activeLeadArticle.id] : []),
    bigReadArticle.id,
    ...leadRelatedArticles.map((a) => a.id),
    ...editorsPicks.map((a) => a.id),
  ]);

  const topStories = siteConfig.fallbackArticles
    .filter((a) => !heroUsedIds.has(a.id))
    .slice(0, 3);

  const chartSpotlights = siteConfig.fallbackArticles
    .filter((a) => a.isChartSpotlight)
    .slice(0, 4);

  const band4ExcludedIds = new Set<string>([
    ...heroUsedIds,
    ...topStories.map((top) => top.id),
    ...chartSpotlights.map((chart) => chart.id),
  ]);

  const band4Articles = siteConfig.fallbackArticles
    .filter((a) => !band4ExcludedIds.has(a.id))
    .slice(0, 3);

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
              className="flex items-center gap-1.5 overflow-x-auto overscroll-x-contain ft-no-scrollbar max-w-full shrink-0"
            >
              {TIME_RANGE_OPTIONS.map((option) => {
                const active = option.id === industryTimeRange;
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectTimeRange(option.id)}
                    className={`shrink-0 whitespace-nowrap px-2.5 py-1 text-[11px] transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold'
                        : 'bg-[#FFF1E5] text-[#66605C] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#33302E] font-medium'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          BAND 1 — HERO 3 CỘT BẤT ĐỐI XỨNG (4 - 5 - 3)
          Mobile order: Big Read -> Lead -> Editor's Picks (riêng tab Ngành: Tin ngành -> Big Read -> Editor's Picks)
          ===================================================================== */}
      <section aria-label="Tin tiêu điểm trang nhất" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 ft-dotted-divider">
        <div
          className={`grid grid-cols-1 lg:grid-cols-12 gap-y-8 lg:gap-y-0 ${
            isIndustryTab ? 'lg:items-start' : ''
          }`}
        >
          {/* LEFT COLUMN (4 cols on Desktop): Lead Story + Related / Kho tin ngành 6 tháng */}
          <div
            className={`${
              isIndustryTab ? 'order-1' : 'order-2'
            } lg:order-1 lg:col-span-4 lg:pr-6 lg:border-r lg:border-[#E6D9CE] flex flex-col ${
              isIndustryTab ? '' : 'justify-between'
            } min-w-0`}
          >
            <div>
              {isIndustryTab && industryFeed.isLoading && (
                <p className="mb-3 px-2.5 py-1.5 text-[11px] text-[#66605C] bg-[#F2DFCE]/75 border border-[#CCC1B7]">
                  Đang tải kho bản tin 6 tháng từ nguồn chính thức ngành {selectedIndustry.name}...
                </p>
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

              {activeLeadArticle && (
                <article className="pb-5 border-b border-[#E6D9CE]">
                  <ArticleTrigger
                    article={activeLeadArticle}
                    onOpenArticle={onOpenArticle}
                    className="group w-full text-left cursor-pointer"
                  >
                    {activeLeadArticle.sourceDomain ? (
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span className="inline-block max-w-full truncate font-mono text-[11px] font-semibold text-[#0A5E66] bg-[#F2DFCE] border border-[#CCC1B7] px-1.5 py-0.5">
                          {activeLeadArticle.sourceDomain}
                        </span>
                        <span className="max-w-full truncate text-[11px] font-bold tracking-wide text-[#990F3D]">
                          {activeLeadArticle.kicker}
                        </span>
                      </div>
                    ) : (
                      <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                        {activeLeadArticle.kicker}
                      </p>
                    )}
                    <h1 className="mt-2 font-serif text-2xl sm:text-[28px] font-bold leading-[1.22] text-[#000000] group-hover:text-[#66605C] transition-colors text-balance line-clamp-3">
                      {activeLeadArticle.title}
                    </h1>
                    <p className="mt-3 text-sm leading-relaxed text-[#66605C] line-clamp-3">
                      {activeLeadArticle.summary}
                    </p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-[#66605C]">
                      <time className="font-mono tabular-nums">{activeLeadArticle.date}</time>
                    </div>
                  </ArticleTrigger>
                </article>
              )}
            </div>

            {/* Related Stories / Danh sách bản tin ngành bên dưới tin chính */}
            {leadRelatedArticles.length > 0 && (
              <div className="divide-y divide-[#E6D9CE] pt-1">
                {leadRelatedArticles.map((related) => (
                  <article key={related.id} className="py-4 last:pb-0">
                    <ArticleTrigger
                      article={related}
                      onOpenArticle={onOpenArticle}
                      className="group w-full text-left cursor-pointer"
                    >
                      {related.sourceDomain ? (
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="inline-block max-w-full truncate font-mono text-[10.5px] font-semibold text-[#0A5E66] bg-[#F2DFCE] border border-[#CCC1B7] px-1.5 py-0.5">
                            {related.sourceDomain}
                          </span>
                          <span className="max-w-full truncate text-[11px] font-bold text-[#990F3D]">
                            {related.kicker}
                          </span>
                        </div>
                      ) : (
                        <p className="text-[11px] font-bold text-[#990F3D]">{related.kicker}</p>
                      )}
                      <h2 className="mt-1 font-serif text-[15px] font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-2">
                        {related.title}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#66605C] line-clamp-2">
                        {related.summary}
                      </p>
                      {related.sourceDomain && (
                        <time className="mt-1.5 block text-[11px] text-[#66605C] font-mono tabular-nums">
                          {related.date}
                        </time>
                      )}
                    </ArticleTrigger>
                  </article>
                ))}
              </div>
            )}

            {/* Nút mở dần thêm 10 bài/lần cho kho tin 6 tháng */}
            {isIndustryTab && remainingIndustryCount > 0 && (
              <div className="mt-5 pt-4 border-t border-[#E6D9CE]">
                <button
                  type="button"
                  onClick={() =>
                    setIndustryVisibleCount((prev) => prev + INDUSTRY_LOAD_MORE_STEP)
                  }
                  className="w-full min-h-[40px] px-4 py-2 text-xs font-semibold bg-[#F2DFCE] hover:bg-[#262A33] text-[#262A33] hover:text-[#FFFFFF] border border-[#CCC1B7] hover:border-[#262A33] transition-colors cursor-pointer"
                >
                  Xem thêm bản tin cũ hơn (còn {remainingIndustryCount} bài)
                </button>
              </div>
            )}
          </div>

          {/* CENTER COLUMN (5 cols on Desktop): The Big Read (#F2DFCE) */}
          <div
            className={`${
              isIndustryTab ? 'order-2' : 'order-1'
            } lg:order-2 lg:col-span-5 lg:px-6 lg:border-r lg:border-[#E6D9CE]`}
          >
            <article className={`${isIndustryTab ? '' : 'h-full'} flex flex-col border border-[#CCC1B7] bg-[#F2DFCE]`}>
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
            <div className="pb-3 border-b border-[#CCC1B7] flex items-center justify-between">
              <h2 className="font-serif text-base font-bold text-[#000000]">
                Editor&apos;s Picks
              </h2>
              <button
                type="button"
                onClick={() => onSelectSection('Góc nhìn')}
                className="text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer"
              >
                Góc nhìn →
              </button>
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

      {/* =====================================================================
          BAND 2 — TOP STORIES & ĐỌC NHIỀU NHẤT (LƯỚI 4 CỘT)
          ===================================================================== */}
      <section aria-label="Tin nổi bật và Đọc nhiều nhất" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 ft-dotted-divider">
        <div className="flex items-baseline justify-between pb-4 mb-6 border-b border-[#CCC1B7]">
          <h2 className="font-serif text-xl font-bold text-[#000000]">
            Top Stories &amp; Phân tích Ngành
          </h2>
          <button
            type="button"
            onClick={() => onSelectSection('Ngành')}
            className="text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer whitespace-nowrap"
          >
            Xem chuyên mục Ngành →
          </button>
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
              {mostReadArticles.slice(0, 5).map((article, idx) => (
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
          BAND 3 — VIDEO / BIỂU ĐỒ CHUYÊN SÂU (DARK STRIP #262A33 FULL-WIDTH)
          ===================================================================== */}
      <section
        aria-label="Biểu đồ và phân tích TradingView chuyên sâu"
        className="w-full bg-[#262A33] text-[#FFFFFF] py-10 sm:py-12 border-y border-[#51555C]"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-[#CCCCCC]/35">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#96CC28] inline-flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Biểu đồ &amp; Dữ liệu TradingView</span>
              </p>
              <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#FFFFFF]">
                Biểu Đồ Chuyên Sâu &amp; Nhịp Đập Thị Trường
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onSelectSection('Cổ phiếu')}
              className="text-xs font-semibold text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem toàn bộ biểu đồ cổ phiếu →
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 sm:gap-y-8 lg:gap-x-0 lg:gap-y-0">
            {chartSpotlights.map((item, idx) => {
              const changeVal = item.changePercent ?? 0;
              const isPositive = changeVal >= 0;
              const chartLink =
                item.chartUrl ??
                `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(
                  item.chartSymbol ?? 'HOSE:VNINDEX'
                )}&${siteConfig.defaultUtm}`;

              return (
                <article
                  key={item.id}
                  className="pb-6 border-b border-[#51555C] last:pb-0 last:border-b-0 sm:pb-0 sm:border-b-0 lg:px-6 lg:first:pl-0 lg:last:pr-0 lg:border-r lg:last:border-r-0 lg:border-[#CCCCCC]/30 flex flex-col justify-between min-w-0"
                >
                  <button
                    type="button"
                    onClick={() => onOpenArticle(item.id)}
                    className="group w-full text-left flex flex-col cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                      <span className="font-mono text-[11px] font-semibold text-[#FFFFFF] tracking-tight tabular-nums">
                        {item.chartSymbol ?? 'HOSE:VNINDEX'}
                      </span>

                      <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
                        {item.price && (
                          <span className="text-[#FFFFFF] font-semibold">
                            {item.price}
                          </span>
                        )}
                        <span
                          className={`px-1.5 py-0.5 text-[10.5px] font-semibold border ${
                            isPositive
                              ? 'text-[#96CC28] border-[#96CC28]/70 bg-[#96CC28]/10'
                              : 'text-[#FF767C] border-[#FF767C]/70 bg-[#FF767C]/10'
                          }`}
                        >
                          {formatSignedPercent(changeVal)}
                        </span>
                      </div>
                    </div>

                    <ChartMiniGraphic variant={idx} isPositive={isPositive} />

                    <p className="mt-3 text-[11px] font-semibold text-[#A8AAAD]">
                      {item.kicker}
                    </p>
                    <h3 className="mt-1 font-serif text-base font-bold leading-snug text-[#FFFFFF] group-hover:text-[#A8AAAD] transition-colors">
                      {item.title}
                    </h3>
                  </button>

                  <div className="mt-4 pt-3 border-t border-[#51555C] flex items-center justify-between gap-2 text-xs text-[#A8AAAD]">
                    <span className="font-mono tabular-nums">{item.date}</span>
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

      {/* =====================================================================
          BAND 4 — CHUYÊN MỤC & HỘP ĐĂNG KÝ BẢN TIN (LƯỚI 4 CỘT)
          ===================================================================== */}
      <section aria-label="Phương pháp, Cổ phiếu và Đăng ký bản tin" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9">
        <div className="flex items-baseline justify-between pb-4 mb-6 border-b border-[#CCC1B7]">
          <h2 className="font-serif text-xl font-bold text-[#000000]">
            Cổ Phiếu, Phương Pháp &amp; Bản Tin Cuối Tuần
          </h2>
          <button
            type="button"
            onClick={() => onSelectSection('Phương pháp')}
            className="text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer whitespace-nowrap"
          >
            Xem Phương pháp →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8 lg:gap-x-0 lg:gap-y-0">
          {/* 3 Columns of Category Articles */}
          {band4Articles.map((article) => (
            <article
              key={article.id}
              className="lg:px-6 lg:first:pl-0 lg:border-r lg:border-[#E6D9CE] flex flex-col justify-between"
            >
              <button
                type="button"
                onClick={() => onOpenArticle(article.id)}
                className="group w-full h-full text-left flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-[#990F3D]">{article.kicker}</p>
                  <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                    {article.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#66605C] line-clamp-3">
                    {article.summary}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#E6D9CE] flex items-center text-xs text-[#66605C]">
                  <time className="font-mono tabular-nums">{article.date}</time>
                </div>
              </button>
            </article>
          ))}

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
                      href={siteConfig.navLinks.newsletter.url}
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
                  href={siteConfig.navLinks.newsletter.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#0A5E66] hover:underline inline-flex items-center gap-1"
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
    </div>
  );
}
