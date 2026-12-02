import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BarChart3, Check, Share2, X } from 'lucide-react';
import { buildTrackedUrl, siteConfig, type FTArticle } from '../config/siteConfig';
import { EditorialMedia } from './EditorialMedia';

const SCROLL_CTA_DISMISSED_KEY = 'hpnews_scroll_cta_dismissed';
const READER_FONT_SIZE_KEY = 'hpnews_reader_font_size';
const FONT_SIZE_STEPS = [16, 18, 20] as const;
type ReaderFontSize = (typeof FONT_SIZE_STEPS)[number];

function extractKeyTakeaways(article: FTArticle): string[] {
  const takeaways: string[] = [];
  if (article.summary?.trim()) {
    takeaways.push(article.summary.trim());
  }

  for (const sec of article.contentSections) {
    if (takeaways.length >= 3) break;
    if (sec.type === 'heading') {
      const cleaned = sec.text.replace(/^\d+\.\s*/, '').trim();
      if (cleaned && !takeaways.includes(cleaned)) {
        takeaways.push(cleaned);
      }
    }
  }

  if (takeaways.length < 2) {
    for (const sec of article.contentSections) {
      if (takeaways.length >= 3) break;
      if (sec.type === 'paragraph') {
        const firstSentence = sec.text.split(/(?<=[.!?])\s+/)[0]?.trim();
        if (firstSentence && firstSentence !== article.summary?.trim() && !takeaways.includes(firstSentence)) {
          takeaways.push(firstSentence);
        }
      }
    }
  }

  return takeaways.slice(0, 3);
}

function formatSeriesValue(value: number): string {
  const hasDecimals = Math.abs(value) < 5000 && !Number.isInteger(value);
  return value.toLocaleString('vi-VN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  });
}

function resolveChartSpotlight(symbol: string): FTArticle | undefined {
  const chartPool = siteConfig.articles.filter(
    (item) => Array.isArray(item.series) && item.series.length >= 2
  );
  const primary = symbol.split('·')[0].trim().toUpperCase();
  const exact = chartPool.find(
    (item) => item.chartSymbol?.toUpperCase() === primary
  );
  if (exact) return exact;

  const shortToken = primary.replace(/^[^:]+:/, '');
  const partial = chartPool.find((item) => {
    const candidate = (item.chartSymbol ?? '').toUpperCase();
    return shortToken && (candidate.endsWith(`:${shortToken}`) || symbol.toUpperCase().includes(candidate));
  });
  if (partial) return partial;

  return (
    chartPool.find((item) => item.chartSymbol === 'HOSE:VNINDEX') ??
    chartPool[0]
  );
}

function InlineArticleChart({
  symbol,
  title,
  caption,
}: {
  symbol: string;
  title: string;
  caption: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const matched = resolveChartSpotlight(symbol);
  const series = matched?.series ?? [1258.4, 1261.2, 1268.45];
  const timeframe = matched?.timeframe ?? '30 phiên';
  const isPositive = (matched?.changePercent ?? 0) >= 0;
  const strokeColor = isPositive ? '#96CC28' : '#FF767C';

  const targetSymbol = matched?.chartSymbol ?? 'HOSE:VNINDEX';
  const slugSymbol = targetSymbol
    .replace(/^[^:]+:/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');

  const chartHref = buildTrackedUrl(
    `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(targetSymbol)}`,
    {
      medium: 'article_reader',
      campaign: 'chart_deep_dive',
      content: `chart_${slugSymbol}`,
    }
  );

  const minVal = Math.min(...series);
  const maxVal = Math.max(...series);
  const span = maxVal - minVal || 1;

  const width = 280;
  const height = 88;
  const padX = 10;
  const padY = 12;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = series.map((val, idx) => {
    const x =
      series.length === 1
        ? width / 2
        : padX + (idx / (series.length - 1)) * plotW;
    const y = padY + (1 - (val - minVal) / span) * plotH;
    return { x, y, val };
  });

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${height - 4} L ${points[0].x.toFixed(2)} ${height - 4} Z`;

  const displayIdx = activeIndex !== null ? activeIndex : points.length - 1;
  const activePt = points[displayIdx];
  const sliceW = plotW / Math.max(points.length, 1);
  const tooltipAlignClass =
    activeIndex === null
      ? 'right-2'
      : activePt.x < width * 0.32
        ? 'left-2'
        : activePt.x > width * 0.68
          ? 'right-2'
          : 'left-1/2 -translate-x-1/2';

  const signedPercent =
    typeof matched?.changePercent === 'number'
      ? `${matched.changePercent > 0 ? '+' : ''}${matched.changePercent.toFixed(2).replace('.', ',')}%`
      : null;

  return (
    <figure className="my-7 bg-[#262A33] text-[#FFFFFF] border border-[#51555C] p-4 sm:p-5 max-w-full overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#51555C]">
        <div className="flex items-center gap-2 min-w-0">
          <BarChart3 className="w-4 h-4 shrink-0 text-[#96CC28]" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold text-[#FFFFFF] truncate tabular-nums">
            {symbol}
          </span>
        </div>

        <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums">
          {matched?.price && (
            <span className="text-[#FFFFFF] font-semibold">{matched.price}</span>
          )}
          {signedPercent && (
            <span
              className={`px-1.5 py-0.5 text-[10px] font-semibold border ${
                isPositive
                  ? 'text-[#96CC28] border-[#96CC28]/70 bg-[#96CC28]/10'
                  : 'text-[#FF767C] border-[#FF767C]/70 bg-[#FF767C]/10'
              }`}
            >
              {signedPercent}
            </span>
          )}
        </div>
      </div>

      <div
        className="mt-3.5 relative bg-[#1E222A] border border-[#51555C] p-2.5 select-none"
        onMouseLeave={() => setActiveIndex(null)}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[10px] text-[#A8AAAD] tabular-nums">
          <span>Khung: {timeframe}</span>
          <span>
            Max {formatSeriesValue(maxVal)} · Min {formatSeriesValue(minVal)}
          </span>
        </div>

        <div className="relative">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Biểu đồ ${symbol} (${timeframe})`}
            className="w-full h-24 sm:h-28 overflow-visible block touch-pan-y"
          >
            <line x1="0" y1="22" x2={width} y2="22" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />
            <line x1="0" y1="44" x2={width} y2="44" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />
            <line x1="0" y1="66" x2={width} y2="66" stroke="#51555C" strokeWidth="0.6" strokeDasharray="2 3" />

            <path d={areaPath} fill={strokeColor} fillOpacity="0.10" />
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {activeIndex !== null && (
              <line
                x1={activePt.x}
                y1="6"
                x2={activePt.x}
                y2={height - 4}
                stroke="#A8AAAD"
                strokeWidth="0.8"
                strokeDasharray="2 2"
              />
            )}

            <circle
              cx={activePt.x}
              cy={activePt.y}
              r={activeIndex !== null ? 4 : 3}
              fill={strokeColor}
              stroke="#1E222A"
              strokeWidth="1.2"
            />

            {points.map((pt, idx) => (
              <rect
                key={idx}
                x={Math.max(0, pt.x - sliceW / 2)}
                y={0}
                width={sliceW}
                height={height}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveIndex(idx);
                }}
              />
            ))}
          </svg>

          {activeIndex !== null && (
            <div
              className={`pointer-events-none absolute top-0.5 ${tooltipAlignClass} bg-[#262A33]/95 border border-[#51555C] px-1.5 py-0.5 text-[10px] font-mono text-[#FFFFFF] whitespace-nowrap tabular-nums z-10`}
            >
              <span className="text-[#A8AAAD]">#{activeIndex + 1}: </span>
              <span className="font-semibold">{formatSeriesValue(activePt.val)}</span>
            </div>
          )}
        </div>
      </div>

      <p className="mt-3 font-serif text-sm sm:text-base font-bold leading-snug text-[#FFFFFF]">
        {title}
      </p>
      <figcaption className="mt-1.5 text-xs leading-relaxed text-[#A8AAAD]">
        {caption}
      </figcaption>

      <div className="mt-3 pt-3 border-t border-[#51555C] flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[10.5px] text-[#A8AAAD] tabular-nums">
          {matched?.updatedLabel ? `Cập nhật ${matched.updatedLabel}` : targetSymbol}
        </span>
        <a
          href={chartHref}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 font-semibold text-[#FFFFFF] hover:text-[#96CC28] transition-colors whitespace-nowrap"
        >
          <span>Mở biểu đồ TradingView →</span>
        </a>
      </div>
    </figure>
  );
}

interface FTArticleReaderProps {
  article: FTArticle;
  relatedArticles: FTArticle[];
  mostReadArticles: FTArticle[];
  onBackHome: () => void;
  onSelectArticle: (articleId: string) => void;
}

export function FTArticleReader({
  article,
  relatedArticles,
  mostReadArticles,
  onBackHome,
  onSelectArticle,
}: FTArticleReaderProps) {
  const [progress, setProgress] = useState(0);
  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => {
    try {
      const saved = Number(window.localStorage.getItem(READER_FONT_SIZE_KEY));
      return (FONT_SIZE_STEPS.includes(saved as ReaderFontSize) ? saved : 16) as ReaderFontSize;
    } catch {
      return 16;
    }
  });
  const [copiedShare, setCopiedShare] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [scrollCtaDismissed, setScrollCtaDismissed] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SCROLL_CTA_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const updateFontSize = (nextSize: ReaderFontSize) => {
    setFontSize(nextSize);
    try {
      window.localStorage.setItem(READER_FONT_SIZE_KEY, String(nextSize));
    } catch {
      // ignore storage restriction
    }
  };

  const shareUrl = (() => {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?article=${encodeURIComponent(article.slug)}`
        : `${siteConfig.substackUrl}?article=${encodeURIComponent(article.slug)}`;
    return buildTrackedUrl(base, {
      medium: 'article_share',
      campaign: 'reader_referral',
      content: 'copy_link',
    });
  })();

  const handleCopyShareUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const area = document.createElement('textarea');
        area.value = shareUrl;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
    } catch {
      // fallback: still show confirmation state if clipboard is blocked by permissions
    }
    setCopiedShare(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedShare(false);
    }, 2000);
  };

  const handleDismissScrollCta = () => {
    setScrollCtaDismissed(true);
    try {
      window.sessionStorage.setItem(SCROLL_CTA_DISMISSED_KEY, '1');
    } catch {
      // ignore storage restriction
    }
  };

  useEffect(() => {
    let rafId = 0;

    const updateProgress = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight <= 0) {
        setProgress(1);
        return;
      }
      setProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };

    const handleScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [article.id]);

  const progressPercent = Math.round(progress * 100);
  const showScrollCta = progress >= 0.65 && !scrollCtaDismissed;
  const takeaways = extractKeyTakeaways(article);
  const firstParagraphIdx = article.contentSections.findIndex(
    (section) => section.type === 'paragraph'
  );
  const fontSizeIdx = FONT_SIZE_STEPS.indexOf(fontSize);

  return (
    <div className="bg-[#FFF1E5] pb-24 lg:pb-16">
      {/* Reading Progress Bar (2px #990F3D) pinned at top viewport edge */}
      <div
        role="progressbar"
        aria-label="Tiến độ đọc bài viết"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
        className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-[#E6D9CE]/80 pointer-events-none"
      >
        <div
          className="h-full bg-[#990F3D] origin-left will-change-transform"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Main 12-Column FT Reader Grid (8 cols Article | 4 cols Related & Most Read) */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* Top Back Navigation */}
        <div className="pb-4 mb-6 border-b border-[#CCC1B7] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0A5E66] hover:text-[#000000] transition-colors cursor-pointer whitespace-nowrap"
          >
            ← Quay lại Trang chủ
          </button>

          <span className="font-mono text-xs tabular-nums text-[#66605C]">
            Tiến độ đọc: {progressPercent}%
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-10 lg:gap-y-0">
          {/* LEFT 8 COLUMNS: Article Reading Canvas */}
          <article className="lg:col-span-8 lg:pr-10 lg:border-r lg:border-[#E6D9CE]">
            <div className="max-w-[58ch]">
              <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                {article.kicker}
              </p>

              <h1 className="mt-2.5 font-serif text-2xl sm:text-3xl lg:text-[36px] font-bold leading-[1.2] text-[#000000] text-balance">
                {article.title}
              </h1>

              <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-[#66605C]">
                {article.summary}
              </p>

              <div className="mt-5 pb-4 border-b border-[#CCC1B7] flex flex-wrap items-center justify-between gap-3 text-xs text-[#66605C]">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <time className="font-mono tabular-nums">{article.date}</time>
                  <span aria-hidden="true">·</span>
                  <span>{article.category}</span>
                </div>

                {/* Minimal Reading Toolbar: A- / A+ & Share */}
                <div className="flex items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Điều chỉnh cỡ chữ"
                    className="inline-flex items-center border border-[#CCC1B7] bg-[#FFF1E5]"
                  >
                    <button
                      type="button"
                      disabled={fontSizeIdx <= 0}
                      onClick={() => {
                        if (fontSizeIdx > 0) updateFontSize(FONT_SIZE_STEPS[fontSizeIdx - 1]);
                      }}
                      aria-label="Giảm cỡ chữ"
                      className="min-h-[44px] min-w-[44px] lg:min-h-[30px] lg:min-w-[32px] px-2 inline-flex items-center justify-center font-serif text-xs font-bold text-[#33302E] hover:bg-[#F2DFCE] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      A-
                    </button>
                    <span className="px-1.5 font-mono text-[11px] text-[#66605C] border-x border-[#E6D9CE] tabular-nums">
                      {fontSize}px
                    </span>
                    <button
                      type="button"
                      disabled={fontSizeIdx >= FONT_SIZE_STEPS.length - 1}
                      onClick={() => {
                        if (fontSizeIdx < FONT_SIZE_STEPS.length - 1) {
                          updateFontSize(FONT_SIZE_STEPS[fontSizeIdx + 1]);
                        }
                      }}
                      aria-label="Tăng cỡ chữ"
                      className="min-h-[44px] min-w-[44px] lg:min-h-[30px] lg:min-w-[32px] px-2 inline-flex items-center justify-center font-serif text-xs font-bold text-[#33302E] hover:bg-[#F2DFCE] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      A+
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    data-share-url={shareUrl}
                    className={`min-h-[44px] min-w-[44px] lg:min-h-[30px] lg:min-w-0 px-3 inline-flex items-center justify-center gap-1.5 border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      copiedShare
                        ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66]'
                        : 'bg-[#FFF1E5] text-[#33302E] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#0A5E66]'
                    }`}
                  >
                    {copiedShare ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Đã sao chép ✓</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Chia sẻ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* 30-Second Key Takeaways Box */}
              {takeaways.length > 0 && (
                <aside
                  aria-label="Điểm nhấn chính (30 giây)"
                  className="my-6 bg-[#F7E8D8] border-l-[3px] border-[#0A5E66] px-4 py-3.5 sm:px-5 sm:py-4"
                >
                  <p className="text-xs font-bold tracking-wider uppercase text-[#0A5E66]">
                    Điểm nhấn chính (30 giây)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-[#33302E]">
                    {takeaways.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 w-1.5 h-1.5 rounded-full bg-[#990F3D] shrink-0"
                        />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </aside>
              )}

              {/* Lead Image if available */}
              {article.imagePlaceholder.src && (
                <figure className="my-6">
                  <EditorialMedia
                    media={article.imagePlaceholder}
                    aspectClass="aspect-[16/9]"
                  />
                  <figcaption className="mt-2 text-xs text-[#66605C] leading-relaxed">
                    {article.imagePlaceholder.caption}
                  </figcaption>
                </figure>
              )}

              {/* Article Content Sections (max 3-line paragraphs + inline [Chart TradingView]) */}
              <div className="mt-6">
                {article.contentSections.map((section, idx) => {
                  if (section.type === 'heading') {
                    return (
                      <h2
                        key={`h-${idx}`}
                        className="mt-8 mb-3 font-serif text-xl font-bold leading-snug text-[#000000]"
                      >
                        {section.text}
                      </h2>
                    );
                  }

                  if (section.type === 'chart') {
                    return (
                      <InlineArticleChart
                        key={`chart-${idx}`}
                        symbol={section.symbol}
                        title={section.title}
                        caption={section.caption}
                      />
                    );
                  }

                  const isOpeningParagraph = idx === firstParagraphIdx;
                  return (
                    <p
                      key={`p-${idx}`}
                      style={{ fontSize: `${fontSize}px` }}
                      className={`mb-4 leading-[1.78] text-[#33302E] ${
                        isOpeningParagraph
                          ? 'lg:first-letter:float-left lg:first-letter:font-serif lg:first-letter:font-bold lg:first-letter:text-[46px] lg:first-letter:leading-[0.82] lg:first-letter:mr-2.5 lg:first-letter:mt-1 lg:first-letter:text-[#990F3D]'
                          : ''
                      }`}
                    >
                      {section.text}
                    </p>
                  );
                })}
              </div>

              {/* End-of-Article Fixed CTA Box (#F2DFCE, border #CCC1B7) */}
              <section
                aria-label="Hành động cuối bài viết"
                className="mt-10 bg-[#F2DFCE] border border-[#CCC1B7] p-6"
              >
                <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                  Đồng hành cùng {siteConfig.brand.name}
                </p>
                <h2 className="mt-1.5 font-serif text-xl font-bold text-[#000000]">
                  Trao đổi trực tiếp &amp; theo dõi danh mục hàng tuần
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#66605C]">
                  Tham gia Room Zalo để cập nhật dữ liệu trong phiên hoặc mở tài khoản giao dịch có
                  hỗ trợ quản trị rủi ro từ {siteConfig.brand.name}.
                </p>

                <div className="mt-5 flex flex-col sm:flex-row gap-3">
                  <a
                    href={siteConfig.navLinks.zalo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors whitespace-nowrap"
                  >
                    <span>Vào {siteConfig.navLinks.zalo.label}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>

                  <a
                    href={siteConfig.navLinks.openAccount.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold bg-[#FFF1E5] text-[#262A33] border border-[#262A33] hover:bg-[#262A33] hover:text-[#FFFFFF] transition-colors whitespace-nowrap"
                  >
                    <span>{siteConfig.navLinks.openAccount.label}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>

                <div className="mt-4 pt-3 border-t border-[#CCC1B7]">
                  <a
                    href={siteConfig.navLinks.newsletter.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A5E66] hover:underline"
                  >
                    <span>{siteConfig.navLinks.newsletter.label} 08:00 Chủ Nhật qua Substack</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </section>

              {/* Legal Disclaimer */}
              <div className="mt-6 pt-5 border-t border-[#CCC1B7]">
                <p className="text-xs leading-relaxed text-[#66605C]">{siteConfig.disclaimer}</p>
              </div>
            </div>
          </article>

          {/* RIGHT 4 COLUMNS: Related Articles & Most Read */}
          <aside className="lg:col-span-4 lg:pl-8 space-y-8">
            {/* Related Articles */}
            <div>
              <h2 className="font-serif text-lg font-bold text-[#000000] pb-2.5 border-b border-[#CCC1B7]">
                Bài liên quan
              </h2>
              <div className="divide-y divide-[#E6D9CE]">
                {relatedArticles.map((related) => (
                  <article key={related.id} className="py-4">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(related.id)}
                      className="group w-full text-left cursor-pointer"
                    >
                      <p className="text-[11px] font-bold text-[#990F3D]">{related.kicker}</p>
                      <h3 className="mt-1 font-serif text-[15px] font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                        {related.title}
                      </h3>
                      <time className="mt-1.5 block text-xs text-[#66605C] font-mono tabular-nums">
                        {related.date}
                      </time>
                    </button>
                  </article>
                ))}
              </div>
            </div>

            {/* Most Read */}
            <div>
              <h2 className="font-serif text-lg font-bold text-[#000000] pb-2.5 border-b border-[#CCC1B7]">
                Đọc nhiều nhất
              </h2>
              <ol className="divide-y divide-[#E6D9CE]">
                {mostReadArticles.slice(0, 5).map((item, idx) => (
                  <li key={item.id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => onSelectArticle(item.id)}
                      className="group w-full text-left flex items-start gap-3 cursor-pointer"
                    >
                      <span className="font-serif text-2xl font-black leading-none text-[#990F3D] tabular-nums w-6 shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#990F3D]">{item.kicker}</p>
                        <h3 className="mt-0.5 font-serif text-sm font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors">
                          {item.title}
                        </h3>
                      </div>
                    </button>
                  </li>
                ))}
              </ol>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onBackHome}
                className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold bg-[#F2DFCE] border border-[#CCC1B7] text-[#33302E] hover:border-[#0A5E66] hover:text-[#0A5E66] transition-colors cursor-pointer"
              >
                ← Quay lại Trang chủ
              </button>
            </div>
          </aside>
        </div>
      </div>

      {/* MOBILE STICKY BOTTOM BAR (< 1024px) while reading (#262A33, #FFFFFF) */}
      {!showScrollCta && (
        <div
          aria-label="Thanh hành động nhanh trên di động"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-[#262A33] text-[#FFFFFF] border-t border-[#51555C] px-3 flex items-center gap-2.5"
        >
          <a
            href={siteConfig.navLinks.zalo.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[40px] inline-flex items-center justify-center px-3 text-xs font-semibold bg-[#515257] hover:bg-[#51555C] text-[#FFFFFF] transition-colors whitespace-nowrap"
          >
            {siteConfig.navLinks.zalo.label}
          </a>
          <a
            href={siteConfig.navLinks.newsletter.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[40px] inline-flex items-center justify-center px-3 text-xs font-semibold bg-[#FFF1E5] text-[#262A33] hover:bg-[#F2DFCE] transition-colors whitespace-nowrap"
          >
            {siteConfig.navLinks.newsletter.label}
          </a>
        </div>
      )}

      {/* 65% SCROLL CONVERSION BAR (#262A33, border-t #990F3D, max 56px on Desktop) */}
      <aside
        aria-label="Mời nhận bản tin cuối tuần"
        aria-hidden={!showScrollCta}
        className={`fixed bottom-0 inset-x-0 z-50 bg-[#262A33] text-[#FFFFFF] border-t-2 border-[#990F3D] lg:h-[56px] transition-transform duration-300 ${
          showScrollCta
            ? 'translate-y-0'
            : 'translate-y-full pointer-events-none'
        }`}
      >
        <div className="max-w-[1280px] mx-auto h-full px-3 sm:px-6 lg:px-8 py-2 lg:py-0 flex items-center justify-between gap-2 sm:gap-4">
          <p className="font-serif text-xs sm:text-sm font-semibold text-[#FFFFFF] truncate min-w-0">
            Bản tin 08:00 Chủ Nhật — Tác động Chính sách tới BCTC
          </p>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <a
              href={siteConfig.ctaLinks.articleScrollCta}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={showScrollCta ? 0 : -1}
              className="min-h-[44px] lg:min-h-0 px-3 sm:px-4 py-1.5 inline-flex items-center gap-1 text-xs font-semibold bg-[#FFF1E5] hover:bg-[#F2DFCE] text-[#262A33] transition-colors whitespace-nowrap"
            >
              <span>{siteConfig.navLinks.newsletter.label}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleDismissScrollCta}
              tabIndex={showScrollCta ? 0 : -1}
              aria-label="Đóng thanh mời nhận bản tin"
              className="min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 lg:w-8 lg:h-8 inline-flex items-center justify-center text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
