import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import { siteConfig, type NavSection } from '../config/siteConfig';
import {
  formatVietnameseDate,
  loadStaticNews,
  parseDateTimestamp,
  stripHtmlTags,
  type StaticNewsPayload,
} from '../utils/staticNewsLoader';

const QUICK_SEARCH_CHIPS = [
  'HPG',
  'Ngân hàng',
  'Thép',
  'Đầu tư công',
  'Lãi suất',
  'Tỷ giá',
] as const;

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function renderHighlightedText(text: string, rawQuery: string): ReactNode {
  const normQuery = normalizeSearchText(rawQuery.trim());
  if (!normQuery) return text;

  const chars = Array.from(text);
  let normJoined = '';
  const charStartIndex: number[] = [];

  for (let i = 0; i < chars.length; i += 1) {
    const normChar = normalizeSearchText(chars[i]);
    for (let j = 0; j < normChar.length; j += 1) {
      charStartIndex.push(i);
    }
    normJoined += normChar;
  }

  const matchStart = normJoined.indexOf(normQuery);
  if (matchStart === -1) return text;

  const origStart = charStartIndex[matchStart];
  const origEnd = charStartIndex[matchStart + normQuery.length - 1] + 1;

  return (
    <>
      {chars.slice(0, origStart).join('')}
      <mark className="bg-[#F2DFCE] text-[#990F3D] font-bold px-0.5 rounded-[2px]">
        {chars.slice(origStart, origEnd).join('')}
      </mark>
      {chars.slice(origEnd).join('')}
    </>
  );
}

interface FTHeaderProps {
  activeSection: NavSection;
  selectedIndustryId: string;
  searchQuery: string;
  searchOpen: boolean;
  isReadingArticle: boolean;
  matchCount: number;
  onSelectSection: (section: NavSection) => void;
  onSelectIndustry: (industryId: string) => void;
  onSearchChange: (query: string) => void;
  onToggleSearch: (open: boolean) => void;
  onOpenArticle?: (articleId: string) => void;
  onGoHome: () => void;
}

export function FTHeader({
  activeSection,
  selectedIndustryId,
  searchQuery,
  searchOpen,
  isReadingArticle,
  matchCount,
  onSelectSection,
  onSelectIndustry,
  onSearchChange,
  onToggleSearch,
  onOpenArticle,
  onGoHome,
}: FTHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCompactSticky, setIsCompactSticky] = useState(false);
  const [desktopIndustryOpen, setDesktopIndustryOpen] = useState(false);
  const [stickyIndustryOpen, setStickyIndustryOpen] = useState(false);
  const [mobileNavIndustryOpen, setMobileNavIndustryOpen] = useState(false);
  const [drawerIndustryOpen, setDrawerIndustryOpen] = useState(false);
  const [stickyArticleTitle, setStickyArticleTitle] = useState('');
  const [paletteQuery, setPaletteQuery] = useState(searchQuery);
  const [staticNews, setStaticNews] = useState<StaticNewsPayload | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const desktopIndustryRef = useRef<HTMLDivElement>(null);
  const stickyIndustryRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
  const desktopCloseTimerRef = useRef<number | null>(null);
  const stickyCloseTimerRef = useRef<number | null>(null);
  const desktopPinnedRef = useRef<boolean>(false);
  const stickyPinnedRef = useRef<boolean>(false);

  useEffect(() => {
    return () => {
      if (desktopCloseTimerRef.current) window.clearTimeout(desktopCloseTimerRef.current);
      if (stickyCloseTimerRef.current) window.clearTimeout(stickyCloseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const compact = window.scrollY > 150;
      setIsCompactSticky(compact);
      if (compact) {
        desktopPinnedRef.current = false;
        setDesktopIndustryOpen(false);
        setMobileNavIndustryOpen(false);
      } else {
        stickyPinnedRef.current = false;
        setStickyIndustryOpen(false);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setDrawerOpen(false);
        setDesktopIndustryOpen(false);
        setStickyIndustryOpen(false);
        setMobileNavIndustryOpen(false);
        onToggleSearch(!searchOpen);
      } else if (event.key === 'Escape' && searchOpen) {
        event.preventDefault();
        onToggleSearch(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [searchOpen, onToggleSearch]);

  useEffect(() => {
    if (!searchOpen) return;
    setPaletteQuery(searchQuery);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    if (!staticNews) {
      loadStaticNews().then((data) => {
        if (data) setStaticNews(data);
      });
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [searchOpen, searchQuery, staticNews]);

  const industrySearchPool = useMemo(() => {
    const industries = staticNews?.industries;
    if (!industries) return [];

    const feedById = new Map(siteConfig.industryFeeds.map((f) => [f.id, f]));
    const rows: {
      id: string;
      industryId: string;
      industryName: string;
      tickers: string[];
      title: string;
      sourceName: string;
      date: string;
      url: string;
      searchBlob: string;
      ts: number;
    }[] = [];

    for (const [industryId, items] of Object.entries(industries)) {
      if (!Array.isArray(items)) continue;
      const meta = feedById.get(industryId);
      const industryName = meta?.name ?? industryId;
      const tickers = meta?.tickers ?? [];

      for (const item of items) {
        if (!item?.title) continue;
        const cleanTitle = stripHtmlTags(item.title);
        const ts = parseDateTimestamp(item.pubDate);
        rows.push({
          id: item.id,
          industryId,
          industryName,
          tickers,
          title: cleanTitle,
          sourceName: stripHtmlTags(item.sourceName || '') || industryName,
          date: formatVietnameseDate(ts) || item.pubDate || '',
          url: item.url,
          searchBlob: normalizeSearchText(
            `${cleanTitle} ${industryName} ${tickers.join(' ')} ${item.sourceName ?? ''} ${item.excerpt ?? ''}`
          ),
          ts,
        });
      }
    }

    return rows.sort((a, b) => b.ts - a.ts);
  }, [staticNews]);

  const { matchedDeepDive, matchedIndustryNews, totalDeepDiveMatches, totalIndustryMatches } =
    useMemo(() => {
      const normQ = normalizeSearchText(paletteQuery.trim());
      const deepDiveCandidates = siteConfig.articles;

      if (!normQ) {
        return {
          matchedDeepDive: deepDiveCandidates.slice(0, 4),
          matchedIndustryNews: industrySearchPool.slice(0, 6),
          totalDeepDiveMatches: deepDiveCandidates.length,
          totalIndustryMatches: industrySearchPool.length,
        };
      }

      const deepDiveHits = deepDiveCandidates.filter((article) => {
        const blob = normalizeSearchText(
          `${article.title} ${article.kicker} ${article.summary} ${article.category} ${article.chartSymbol ?? ''}`
        );
        return blob.includes(normQ);
      });

      const industryHits = industrySearchPool.filter((row) =>
        row.searchBlob.includes(normQ)
      );

      return {
        matchedDeepDive: deepDiveHits.slice(0, 6),
        matchedIndustryNews: industryHits.slice(0, 10),
        totalDeepDiveMatches: deepDiveHits.length,
        totalIndustryMatches: industryHits.length,
      };
    }, [paletteQuery, industrySearchPool]);

  useEffect(() => {
    if (!desktopIndustryOpen && !stickyIndustryOpen && !mobileNavIndustryOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        desktopIndustryOpen &&
        desktopIndustryRef.current &&
        !desktopIndustryRef.current.contains(target)
      ) {
        desktopPinnedRef.current = false;
        setDesktopIndustryOpen(false);
      }
      if (
        stickyIndustryOpen &&
        stickyIndustryRef.current &&
        !stickyIndustryRef.current.contains(target)
      ) {
        stickyPinnedRef.current = false;
        setStickyIndustryOpen(false);
      }
      if (
        mobileNavIndustryOpen &&
        mobileNavRef.current &&
        !mobileNavRef.current.contains(target)
      ) {
        setMobileNavIndustryOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        desktopPinnedRef.current = false;
        stickyPinnedRef.current = false;
        setDesktopIndustryOpen(false);
        setStickyIndustryOpen(false);
        setMobileNavIndustryOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [desktopIndustryOpen, stickyIndustryOpen, mobileNavIndustryOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [drawerOpen]);

  const closeAllIndustryMenus = () => {
    desktopPinnedRef.current = false;
    stickyPinnedRef.current = false;
    setDesktopIndustryOpen(false);
    setStickyIndustryOpen(false);
    setMobileNavIndustryOpen(false);
    setDrawerIndustryOpen(false);
  };

  const handleSectionSelect = (section: NavSection) => {
    closeAllIndustryMenus();
    onSelectSection(section);
  };

  const handleIndustryPick = (industryId: string) => {
    closeAllIndustryMenus();
    setDrawerOpen(false);
    onSelectIndustry(industryId);
  };

  const handleDrawerSelect = (section: NavSection) => {
    closeAllIndustryMenus();
    setDrawerOpen(false);
    onSelectSection(section);
  };

  useEffect(() => {
    if (!isReadingArticle) {
      setStickyArticleTitle('');
      return;
    }
    const rafId = requestAnimationFrame(() => {
      const h1Text =
        document.querySelector('main article h1')?.textContent?.trim() ?? '';
      setStickyArticleTitle(h1Text);
    });
    return () => cancelAnimationFrame(rafId);
  }, [isReadingArticle, activeSection, selectedIndustryId]);

  const activeIndustryName =
    activeSection === 'Ngành'
      ? siteConfig.industryFeeds.find((ind) => ind.id === selectedIndustryId)?.name ?? ''
      : '';

  const stickyContextLabel = isReadingArticle
    ? stickyArticleTitle
    : activeIndustryName;

  const industryById = new Map(siteConfig.industryFeeds.map((ind) => [ind.id, ind]));

  const handleDesktopIndustryEnter = () => {
    if (desktopCloseTimerRef.current) {
      window.clearTimeout(desktopCloseTimerRef.current);
      desktopCloseTimerRef.current = null;
    }
    setDesktopIndustryOpen(true);
  };

  const handleDesktopIndustryLeave = () => {
    if (desktopCloseTimerRef.current) window.clearTimeout(desktopCloseTimerRef.current);
    desktopCloseTimerRef.current = window.setTimeout(() => {
      desktopPinnedRef.current = false;
      setDesktopIndustryOpen(false);
    }, 150);
  };

  const handleDesktopIndustryClick = () => {
    if (desktopCloseTimerRef.current) {
      window.clearTimeout(desktopCloseTimerRef.current);
      desktopCloseTimerRef.current = null;
    }
    if (desktopPinnedRef.current) {
      desktopPinnedRef.current = false;
      setDesktopIndustryOpen(false);
    } else {
      desktopPinnedRef.current = true;
      setDesktopIndustryOpen(true);
    }
  };

  const handleStickyIndustryEnter = () => {
    if (stickyCloseTimerRef.current) {
      window.clearTimeout(stickyCloseTimerRef.current);
      stickyCloseTimerRef.current = null;
    }
    setStickyIndustryOpen(true);
  };

  const handleStickyIndustryLeave = () => {
    if (stickyCloseTimerRef.current) window.clearTimeout(stickyCloseTimerRef.current);
    stickyCloseTimerRef.current = window.setTimeout(() => {
      stickyPinnedRef.current = false;
      setStickyIndustryOpen(false);
    }, 150);
  };

  const handleStickyIndustryClick = () => {
    if (stickyCloseTimerRef.current) {
      window.clearTimeout(stickyCloseTimerRef.current);
      stickyCloseTimerRef.current = null;
    }
    if (stickyPinnedRef.current) {
      stickyPinnedRef.current = false;
      setStickyIndustryOpen(false);
    } else {
      stickyPinnedRef.current = true;
      setStickyIndustryOpen(true);
    }
  };

  const renderDesktopMegaMenu = () => (
    <div className="absolute left-1/2 -translate-x-1/2 top-full pt-0 z-50 w-[620px] max-w-[calc(100vw-2rem)]">
      <div
        role="menu"
        aria-label="Danh sách 18 ngành"
        className="bg-[#FFF1E5] border border-[#CCC1B7] shadow-[0_14px_30px_rgba(38,42,51,0.14)]"
      >
        <div className="px-4 py-2 border-b border-[#E6D9CE] bg-[#F2DFCE]/55 flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-wider uppercase text-[#990F3D]">
            18 ngành theo dõi
          </span>
          <span className="text-[11px] text-[#66605C]">
            Chọn ngành để xem bản tin
          </span>
        </div>
        <div className="grid grid-cols-2 gap-x-5 gap-y-4 p-4">
          {siteConfig.industryGroups.map((group) => (
            <div key={group.id} className="min-w-0">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#990F3D] pb-1.5 mb-1.5 border-b border-[#E6D9CE]">
                {group.label}
              </p>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                {group.industryIds.map((indId) => {
                  const industry = industryById.get(indId);
                  if (!industry) return null;
                  const isSelected =
                    !isReadingArticle &&
                    activeSection === 'Ngành' &&
                    selectedIndustryId === industry.id;
                  return (
                    <button
                      key={industry.id}
                      type="button"
                      role="menuitem"
                      onClick={() => handleIndustryPick(industry.id)}
                      className={`w-full text-left px-2 py-1.5 text-[13px] transition-colors cursor-pointer border-l-2 truncate ${
                        isSelected
                          ? 'bg-[#F2DFCE] text-[#0A5E66] border-[#0A5E66] font-bold'
                          : 'bg-transparent text-[#33302E] border-transparent hover:bg-[#F2DFCE]/80 hover:text-[#0A5E66] font-medium'
                      }`}
                    >
                      {industry.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. MARKET TICKER STRIP (#262A33): 4 indices in 2x2 grid on Mobile, single row on Desktop */}
      <div
        aria-label="Chỉ số thị trường"
        className="bg-[#262A33] text-[#FFFFFF] border-b border-[#51555C]"
      >
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6 lg:px-8 py-2 lg:py-0 lg:h-10 flex items-center">
          <div className="w-full grid grid-cols-2 gap-x-2.5 gap-y-1.5 lg:flex lg:items-center lg:gap-7">
            {siteConfig.marketTicker.map((item) => {
              const isUp = item.status === 'up';
              return (
                <div
                  key={item.id}
                  className="inline-flex items-center justify-between lg:justify-start gap-1 lg:gap-2 text-[10.5px] lg:text-xs whitespace-nowrap min-w-0"
                >
                  <div className="inline-flex items-center gap-1 lg:gap-1.5 min-w-0">
                    <span className="font-semibold text-[#FFFFFF]">{item.name}</span>
                    <span className="font-mono tabular-nums text-[#A8AAAD]">{item.value}</span>
                  </div>
                  <span
                    className={`font-mono text-[10px] lg:text-[11px] font-semibold tabular-nums px-1 lg:px-1.5 py-0.5 border shrink-0 ${
                      isUp
                        ? 'text-[#96CC28] border-[#96CC28]'
                        : 'text-[#FF767C] border-[#FF767C]'
                    }`}
                  >
                    {item.change}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. FULL MASTHEAD & NAVIGATION (#FFF1E5) */}
      <header className="bg-[#FFF1E5]">
        {/* Row 1: Hamburger + Search (Left) | HP NEWS Serif Wordmark (Center) | CTAs (Right) */}
        <div className="border-b border-[#CCC1B7]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-20 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            {/* Left controls */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileNavIndustryOpen(false);
                  setDrawerOpen(true);
                }}
                aria-expanded={drawerOpen}
                aria-label="Mở menu chuyên mục"
                className="inline-flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 text-[#33302E] hover:text-[#0A5E66] transition-colors cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onToggleSearch(!searchOpen)}
                aria-expanded={searchOpen}
                aria-label="Tìm kiếm bài viết"
                className={`inline-flex items-center justify-center w-11 h-11 lg:w-10 lg:h-10 transition-colors cursor-pointer ${
                  searchOpen || searchQuery
                    ? 'text-[#0A5E66]'
                    : 'text-[#33302E] hover:text-[#0A5E66]'
                }`}
              >
                {searchOpen ? (
                  <X className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Search className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Center FT Wordmark */}
            <div className="text-center">
              <button
                type="button"
                onClick={() => {
                  closeAllIndustryMenus();
                  onGoHome();
                }}
                className="font-serif font-black text-2xl sm:text-3xl lg:text-[38px] tracking-[0.06em] leading-none text-[#000000] hover:text-[#66605C] transition-colors cursor-pointer whitespace-nowrap"
              >
                {siteConfig.brand.wordmark}
              </button>
            </div>

            {/* Right CTAs */}
            <div className="flex items-center justify-end gap-3 sm:gap-4">
              <a
                href={siteConfig.ctaLinks.header.zalo}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center text-xs lg:text-sm font-semibold text-[#33302E] hover:text-[#0A5E66] transition-colors whitespace-nowrap shrink-0"
              >
                {siteConfig.navLinks.zalo.label}
              </a>
              <a
                href={siteConfig.ctaLinks.header.newsletter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 px-3 sm:px-4 py-2 text-xs lg:text-sm font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
              >
                {siteConfig.navLinks.newsletter.label}
              </a>
            </div>
          </div>
        </div>

        {/* Row 2 (Desktop): 5-item Horizontal Navigation Bar + 18-Industry Mega-Menu */}
        <nav
          aria-label="Chuyên mục chính"
          className="hidden lg:block border-b border-[#CCC1B7] bg-[#FFF1E5] relative z-30"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center gap-8">
            {siteConfig.mainNavItems.map((item) => {
              if (item.externalUrl) {
                return (
                  <a
                    key={item.id}
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 inline-flex items-center gap-1 text-[13px] font-semibold tracking-wide text-[#33302E] hover:text-[#0A5E66] border-b-2 border-transparent -mb-[1px] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                );
              }

              const isActive = !isReadingArticle && item.section === activeSection;

              if (item.hasIndustryDropdown) {
                return (
                  <div
                    key={item.id}
                    ref={desktopIndustryRef}
                    className="relative"
                    onMouseEnter={handleDesktopIndustryEnter}
                    onMouseLeave={handleDesktopIndustryLeave}
                  >
                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={desktopIndustryOpen}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={handleDesktopIndustryClick}
                      className={`py-3 inline-flex items-center gap-1 text-[13px] font-semibold tracking-wide transition-colors border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive || desktopIndustryOpen
                          ? 'text-[#0A5E66] border-[#0A5E66]'
                          : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span
                        aria-hidden="true"
                        className={`text-[10px] leading-none transition-transform duration-150 ${
                          desktopIndustryOpen ? 'rotate-180' : ''
                        }`}
                      >
                        ▾
                      </span>
                    </button>

                    {desktopIndustryOpen && renderDesktopMegaMenu()}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => item.section && handleSectionSelect(item.section)}
                  className={`py-3 text-[13px] font-semibold tracking-wide transition-colors border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0A5E66] border-[#0A5E66]'
                      : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Row 2 (Mobile): Compact 5-item Navigation Bar + Inline 2-Column 18-Industry Dropdown */}
        <div
          ref={mobileNavRef}
          className="lg:hidden border-b border-[#CCC1B7] bg-[#FFF1E5]"
        >
          <nav
            aria-label="Chuyên mục chính trên di động"
            className="px-3 sm:px-6 flex items-center justify-between sm:justify-center sm:gap-6 overflow-x-auto ft-no-scrollbar"
          >
            {siteConfig.mainNavItems.map((item) => {
              if (item.externalUrl) {
                return (
                  <a
                    key={item.id}
                    href={item.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] min-w-[44px] py-2.5 px-1.5 inline-flex items-center justify-center gap-0.5 text-xs font-semibold text-[#33302E] hover:text-[#0A5E66] border-b-2 border-transparent -mb-[1px] whitespace-nowrap shrink-0"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                );
              }

              const isActive = !isReadingArticle && item.section === activeSection;

              if (item.hasIndustryDropdown) {
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-expanded={mobileNavIndustryOpen}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => setMobileNavIndustryOpen((prev) => !prev)}
                    className={`min-h-[44px] min-w-[44px] py-2.5 px-1.5 inline-flex items-center justify-center gap-1 text-xs font-semibold border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      isActive || mobileNavIndustryOpen
                        ? 'text-[#0A5E66] border-[#0A5E66]'
                        : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`text-[10px] leading-none transition-transform duration-150 ${
                        mobileNavIndustryOpen ? 'rotate-180' : ''
                      }`}
                    >
                      ▾
                    </span>
                  </button>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => item.section && handleSectionSelect(item.section)}
                  className={`min-h-[44px] min-w-[44px] py-2.5 px-1.5 inline-flex items-center justify-center text-xs font-semibold border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[#0A5E66] border-[#0A5E66]'
                      : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Inline 2-Column 18-Industry Grid right underneath Mobile "Ngành ▾" */}
          {mobileNavIndustryOpen && (
            <div
              role="region"
              aria-label="Chọn 18 ngành trên di động"
              className="border-t border-[#CCC1B7] bg-[#FFF1E5]"
            >
              <div className="px-4 py-1.5 bg-[#F2DFCE]/65 border-b border-[#E6D9CE] flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider uppercase text-[#990F3D]">
                  Chọn ngành (18)
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavIndustryOpen(false)}
                  aria-label="Đóng danh sách ngành"
                  className="inline-flex items-center justify-center w-11 h-11 text-[#33302E] hover:text-[#0A5E66] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 p-3">
                {siteConfig.industryFeeds.map((industry) => {
                  const isSelected =
                    !isReadingArticle &&
                    activeSection === 'Ngành' &&
                    selectedIndustryId === industry.id;
                  return (
                    <button
                      key={industry.id}
                      type="button"
                      onClick={() => handleIndustryPick(industry.id)}
                      className={`w-full min-h-[44px] min-w-[44px] flex items-center text-left px-3 py-2 text-xs transition-colors cursor-pointer border truncate ${
                        isSelected
                          ? 'bg-[#F2DFCE] text-[#0A5E66] border-[#0A5E66] font-bold'
                          : 'bg-[#FFF1E5] text-[#33302E] border-[#E6D9CE] hover:bg-[#F2DFCE]/70 hover:text-[#0A5E66] font-medium'
                      }`}
                    >
                      {industry.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* 3. STICKY COMPACT NAV (Appears smoothly on scroll past full Ticker + Masthead) */}
      {isCompactSticky && (
        <div
          aria-label="Thanh điều hướng nhanh"
          className={`fixed left-0 right-0 z-40 bg-[#FFF1E5]/98 backdrop-blur-xs border-b border-[#CCC1B7] ${
            isReadingArticle ? 'top-[3px]' : 'top-0'
          }`}
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
            {/* Left: Menu + Search + Compact Wordmark */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Mở menu chuyên mục"
                className="inline-flex items-center justify-center w-9 h-9 text-[#33302E] hover:text-[#0A5E66] cursor-pointer"
              >
                <Menu className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onToggleSearch(!searchOpen)}
                aria-label="Tìm kiếm bài viết"
                className={`inline-flex items-center justify-center w-9 h-9 cursor-pointer ${
                  searchOpen || searchQuery
                    ? 'text-[#0A5E66]'
                    : 'text-[#33302E] hover:text-[#0A5E66]'
                }`}
              >
                {searchOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Search className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  closeAllIndustryMenus();
                  onGoHome();
                }}
                className="pl-1 font-serif font-black text-lg tracking-[0.06em] text-[#000000] hover:text-[#66605C] cursor-pointer whitespace-nowrap"
              >
                {siteConfig.brand.wordmark}
              </button>
              {stickyContextLabel && (
                <span
                  title={stickyContextLabel}
                  className="hidden xl:inline-block pl-2.5 ml-1 border-l border-[#CCC1B7] text-xs font-medium text-[#66605C] max-w-[190px] truncate"
                >
                  {stickyContextLabel}
                </span>
              )}
            </div>

            {/* Center: Compact Desktop Sections (5 items + Mega-Menu) */}
            <nav aria-label="Điều hướng nhanh chuyên mục" className="hidden lg:flex items-center gap-6">
              {siteConfig.mainNavItems.map((item) => {
                if (item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={item.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-12 inline-flex items-center gap-1 text-xs font-semibold text-[#33302E] hover:text-[#0A5E66] border-b-2 border-transparent transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  );
                }

                const isActive = !isReadingArticle && item.section === activeSection;

                if (item.hasIndustryDropdown) {
                  return (
                    <div
                      key={item.id}
                      ref={stickyIndustryRef}
                      className="relative"
                      onMouseEnter={handleStickyIndustryEnter}
                      onMouseLeave={handleStickyIndustryLeave}
                    >
                      <button
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={stickyIndustryOpen}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={handleStickyIndustryClick}
                        className={`h-12 inline-flex items-center gap-1 text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isActive || stickyIndustryOpen
                            ? 'text-[#0A5E66] border-[#0A5E66]'
                            : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          aria-hidden="true"
                          className={`text-[10px] leading-none transition-transform duration-150 ${
                            stickyIndustryOpen ? 'rotate-180' : ''
                          }`}
                        >
                          ▾
                        </span>
                      </button>

                      {stickyIndustryOpen && renderDesktopMegaMenu()}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => item.section && handleSectionSelect(item.section)}
                    className={`h-12 inline-flex items-center text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-[#0A5E66] border-[#0A5E66]'
                        : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right: Compact Subscribe CTA */}
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={siteConfig.ctaLinks.header.zalo}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center text-xs font-semibold text-[#33302E] hover:text-[#0A5E66] whitespace-nowrap"
              >
                {siteConfig.navLinks.zalo.label}
              </a>
              <a
                href={siteConfig.ctaLinks.header.newsletter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] lg:min-h-0 lg:min-w-0 px-3 py-1.5 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors whitespace-nowrap"
              >
                {siteConfig.navLinks.newsletter.label}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* 4. FT SIDE DRAWER (Left Slide-Over Panel) */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Danh mục HP News"
          className="fixed inset-0 z-50 flex"
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-[#262A33]/60 backdrop-blur-[1px]"
            aria-hidden="true"
          />

          <div className="relative z-10 w-[86%] max-w-[340px] h-full bg-[#FFF1E5] border-r border-[#CCC1B7] flex flex-col overflow-y-auto">
            <div className="px-5 h-16 shrink-0 flex items-center justify-between border-b border-[#CCC1B7] sticky top-0 z-10 bg-[#FFF1E5]">
              <button
                type="button"
                onClick={() => {
                  closeAllIndustryMenus();
                  setDrawerOpen(false);
                  onGoHome();
                }}
                className="font-serif font-black text-xl tracking-[0.06em] text-[#000000] cursor-pointer"
              >
                {siteConfig.brand.wordmark}
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Đóng menu"
                className="inline-flex items-center justify-center w-10 h-10 text-[#33302E] hover:text-[#0A5E66] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Search inside Drawer */}
            <div className="p-5 border-b border-[#E6D9CE]">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#66605C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Tìm nhanh bài viết..."
                  aria-label="Tìm nhanh bài viết trong menu"
                  className="w-full h-10 pl-9 pr-8 bg-[#FFFFFF] border border-[#CCC1B7] text-sm text-[#33302E] placeholder:text-[#66605C]/75 focus:border-[#0A5E66]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    aria-label="Xóa từ khóa"
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#66605C] hover:text-[#000000] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Section Links (5 items + collapsible 2-col 18-industry grid) */}
            <nav aria-label="Chuyên mục trong menu" className="px-5 py-4 flex flex-col">
              <p className="text-[11px] font-semibold tracking-wider text-[#990F3D] mb-2">
                Chuyên mục
              </p>
              {siteConfig.mainNavItems.map((item) => {
                if (item.externalUrl) {
                  return (
                    <a
                      key={item.id}
                      href={
                        item.id === 'chuyen-sau'
                          ? siteConfig.ctaLinks.drawer.chuyenSau
                          : item.externalUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setDrawerOpen(false)}
                      className="w-full text-left py-3 border-b border-[#E6D9CE] text-sm font-semibold text-[#33302E] hover:text-[#0A5E66] transition-colors flex items-center justify-between"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </a>
                  );
                }

                const isActive = !isReadingArticle && item.section === activeSection;

                if (item.hasIndustryDropdown) {
                  return (
                    <div key={item.id} className="border-b border-[#E6D9CE]">
                      <button
                        type="button"
                        aria-expanded={drawerIndustryOpen}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => setDrawerIndustryOpen((prev) => !prev)}
                        className={`w-full text-left py-3 text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                          isActive || drawerIndustryOpen
                            ? 'text-[#0A5E66]'
                            : 'text-[#33302E] hover:text-[#0A5E66]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <span>{item.label}</span>
                          <span
                            aria-hidden="true"
                            className={`text-xs leading-none transition-transform duration-150 ${
                              drawerIndustryOpen ? 'rotate-180' : ''
                            }`}
                          >
                            ▾
                          </span>
                        </span>
                        {isActive && (
                          <span className="text-[11px] font-mono text-[#0A5E66]">Đang xem</span>
                        )}
                      </button>

                      {drawerIndustryOpen && (
                        <div className="max-h-[240px] overflow-y-auto overscroll-contain grid grid-cols-2 gap-2 pb-3 pt-1 pr-0.5">
                          {siteConfig.industryFeeds.map((industry) => {
                            const isSelected =
                              !isReadingArticle &&
                              activeSection === 'Ngành' &&
                              selectedIndustryId === industry.id;
                            return (
                              <button
                                key={industry.id}
                                type="button"
                                onClick={() => handleIndustryPick(industry.id)}
                                className={`w-full min-h-[44px] min-w-[44px] flex items-center text-left px-2.5 py-2 text-xs transition-colors cursor-pointer border truncate ${
                                  isSelected
                                    ? 'bg-[#F2DFCE] text-[#0A5E66] border-[#0A5E66] font-bold'
                                    : 'bg-[#FFF1E5] text-[#33302E] border-[#E6D9CE] hover:bg-[#F2DFCE]/70 hover:text-[#0A5E66] font-medium'
                                }`}
                              >
                                {industry.name}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => item.section && handleDrawerSelect(item.section)}
                    className={`w-full text-left py-3 border-b border-[#E6D9CE] text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                      isActive ? 'text-[#0A5E66]' : 'text-[#33302E] hover:text-[#0A5E66]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span className="text-[11px] font-mono text-[#0A5E66]">Đang xem</span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Drawer CTA Block */}
            <div className="mt-auto p-4 bg-[#F2DFCE] border-t border-[#CCC1B7] space-y-1.5">
              <p className="font-serif text-sm font-bold text-[#000000]">
                Bản tin 08:00 Chủ Nhật
              </p>
              <p className="text-xs leading-relaxed text-[#66605C]">
                {siteConfig.brand.tagline}
              </p>
              <a
                href={siteConfig.ctaLinks.drawer.newsletter}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors"
              >
                <span>{siteConfig.navLinks.newsletter.label} qua Substack</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <div className="flex items-center justify-between pt-1 text-xs font-semibold">
                <a
                  href={siteConfig.ctaLinks.drawer.zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex items-center gap-1 text-[#33302E] hover:text-[#0A5E66]"
                >
                  <span>{siteConfig.navLinks.zalo.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={siteConfig.ctaLinks.drawer.openAccount}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] flex items-center gap-1 text-[#33302E] hover:text-[#0A5E66]"
                >
                  <span>{siteConfig.navLinks.openAccount.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* 5. COMMAND PALETTE SEARCH MODAL (Ctrl+K / Cmd+K) */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tìm kiếm tức thời HP News"
          className="fixed inset-0 z-50 flex items-start justify-center p-2 sm:p-6 pt-3 sm:pt-14"
        >
          <div
            className="fixed inset-0 bg-[#262A33]/60 backdrop-blur-[1px]"
            onClick={() => onToggleSearch(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-2xl bg-[#FFF1E5] border border-[#CCC1B7] shadow-[0_20px_50px_rgba(38,42,51,0.28)] flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[82vh] overflow-hidden">
            {/* Search Input Header */}
            <div className="px-3 sm:px-4 py-2.5 border-b border-[#CCC1B7] bg-[#FFF1E5] flex items-center gap-2 shrink-0">
              <Search className="w-4 h-4 text-[#66605C] shrink-0" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && paletteQuery.trim()) {
                    onSearchChange(paletteQuery.trim());
                    onToggleSearch(false);
                  }
                }}
                placeholder="Tìm mã cổ phiếu (HPG, MBB, GMD), ngành hoặc chủ đề..."
                aria-label="Tìm kiếm bài viết HP News"
                className="flex-1 min-w-0 min-h-[44px] bg-transparent text-sm text-[#000000] placeholder:text-[#66605C]/80 focus:outline-none"
              />
              {paletteQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setPaletteQuery('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#66605C] hover:text-[#000000] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono text-[#66605C] border border-[#CCC1B7] bg-[#F2DFCE]/70 shrink-0">
                ESC
              </span>
              <button
                type="button"
                onClick={() => onToggleSearch(false)}
                aria-label="Đóng hộp thoại tìm kiếm"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#33302E] hover:text-[#0A5E66] border-l border-[#E6D9CE] pl-2 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Search Chips */}
            <div className="px-3 sm:px-4 py-2.5 border-b border-[#E6D9CE] bg-[#F2DFCE]/55 flex items-center gap-1.5 overflow-x-auto ft-no-scrollbar shrink-0">
              <span className="text-[11px] font-mono text-[#66605C] shrink-0 mr-1">
                Tìm nhanh:
              </span>
              {QUICK_SEARCH_CHIPS.map((chip) => {
                const isSelected =
                  normalizeSearchText(paletteQuery.trim()) === normalizeSearchText(chip);
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      setPaletteQuery(chip);
                      searchInputRef.current?.focus();
                    }}
                    className={`shrink-0 whitespace-nowrap min-h-[36px] sm:min-h-0 px-2.5 py-1 text-xs transition-colors cursor-pointer border ${
                      isSelected
                        ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold'
                        : 'bg-[#FFF1E5] text-[#33302E] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#0A5E66] font-medium'
                    }`}
                  >
                    {chip}
                  </button>
                );
              })}
            </div>

            {/* Independent Scrollable Results */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#E6D9CE]">
              {/* Group 1: Phân tích chuyên sâu */}
              <div className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E6D9CE]">
                  <p className="text-[11px] font-bold tracking-wider uppercase text-[#990F3D]">
                    Phân tích chuyên sâu
                  </p>
                  <span className="text-[11px] font-mono text-[#66605C] tabular-nums">
                    {totalDeepDiveMatches} bài
                  </span>
                </div>

                {matchedDeepDive.length === 0 ? (
                  <p className="py-2 text-xs text-[#66605C]">
                    Không có bài phân tích chuyên sâu khớp từ khóa &ldquo;{paletteQuery}&rdquo;.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6D9CE]/70">
                    {matchedDeepDive.map((article) => (
                      <li key={article.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleSearch(false);
                            if (onOpenArticle) {
                              onOpenArticle(article.id);
                            } else {
                              onSearchChange(article.title);
                            }
                          }}
                          className="w-full text-left py-2.5 hover:bg-[#F2DFCE]/60 px-2 -mx-2 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#990F3D] truncate">
                              {renderHighlightedText(article.kicker, paletteQuery)}
                            </span>
                            <span className="font-mono text-[#66605C] shrink-0 tabular-nums">
                              {article.date}
                            </span>
                          </div>
                          <p className="mt-0.5 font-serif text-sm font-bold leading-snug text-[#000000] line-clamp-2">
                            {renderHighlightedText(article.title, paletteQuery)}
                          </p>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Group 2: Kho tin 18 ngành */}
              <div className="p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#E6D9CE]">
                  <p className="text-[11px] font-bold tracking-wider uppercase text-[#0A5E66]">
                    Kho tin 18 ngành
                  </p>
                  <span className="text-[11px] font-mono text-[#66605C] tabular-nums">
                    {totalIndustryMatches} bản tin
                  </span>
                </div>

                {matchedIndustryNews.length === 0 ? (
                  <p className="py-2 text-xs text-[#66605C]">
                    {staticNews
                      ? `Không có bản tin ngành khớp từ khóa "${paletteQuery}".`
                      : 'Đang nạp kho tin 18 ngành...'}
                  </p>
                ) : (
                  <ul className="divide-y divide-[#E6D9CE]/70">
                    {matchedIndustryNews.map((item) => (
                      <li key={item.id}>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onToggleSearch(false)}
                          className="block py-2.5 hover:bg-[#F2DFCE]/60 px-2 -mx-2 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#0A5E66] truncate">
                              {renderHighlightedText(item.industryName, paletteQuery)} ·{' '}
                              <span className="text-[#990F3D]">{item.sourceName}</span>
                            </span>
                            <span className="font-mono text-[#66605C] shrink-0 tabular-nums">
                              {item.date}
                            </span>
                          </div>
                          <p className="mt-0.5 font-serif text-sm font-bold leading-snug text-[#000000] line-clamp-2">
                            {renderHighlightedText(item.title, paletteQuery)}
                          </p>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Footer Hint */}
            <div className="px-3 sm:px-4 py-2 border-t border-[#CCC1B7] bg-[#F2DFCE]/65 flex items-center justify-between gap-2 text-[11px] text-[#66605C] shrink-0">
              <span className="truncate">
                Hỗ trợ gõ không dấu (vd: <span className="font-mono text-[#33302E]">ngan hang</span>,{' '}
                <span className="font-mono text-[#33302E]">HPG</span>)
              </span>
              <span className="hidden sm:inline font-mono shrink-0">Ctrl+K / Cmd+K</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
