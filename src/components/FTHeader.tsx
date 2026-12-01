import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Search, X } from 'lucide-react';
import { siteConfig, type NavSection } from '../config/siteConfig';

interface FTHeaderProps {
  activeSection: NavSection;
  searchQuery: string;
  searchOpen: boolean;
  isReadingArticle: boolean;
  matchCount: number;
  onSelectSection: (section: NavSection) => void;
  onSearchChange: (query: string) => void;
  onToggleSearch: (open: boolean) => void;
  onGoHome: () => void;
}

export function FTHeader({
  activeSection,
  searchQuery,
  searchOpen,
  isReadingArticle,
  matchCount,
  onSelectSection,
  onSearchChange,
  onToggleSearch,
  onGoHome,
}: FTHeaderProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isCompactSticky, setIsCompactSticky] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsCompactSticky(window.scrollY > 150);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [searchOpen]);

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

  const handleDrawerSelect = (section: NavSection) => {
    setDrawerOpen(false);
    onSelectSection(section);
  };

  return (
    <>
      {/* 1. MARKET TICKER STRIP (#262A33): 4 indices on Desktop, 2 indices on Mobile */}
      <div
        aria-label="Chỉ số thị trường"
        className="bg-[#262A33] text-[#FFFFFF] border-b border-[#51555C]"
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-5 sm:gap-7">
            {siteConfig.marketTicker.map((item, idx) => {
              const isUp = item.status === 'up';
              const mobileVisibility = idx >= 2 ? 'hidden lg:inline-flex' : 'inline-flex';
              return (
                <div
                  key={item.id}
                  className={`${mobileVisibility} items-center gap-2 text-xs whitespace-nowrap shrink-0`}
                >
                  <span className="font-semibold text-[#FFFFFF]">{item.name}</span>
                  <span className="font-mono tabular-nums text-[#A8AAAD]">{item.value}</span>
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums px-1.5 py-0.5 border ${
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
                onClick={() => setDrawerOpen(true)}
                aria-expanded={drawerOpen}
                aria-label="Mở menu chuyên mục"
                className="inline-flex items-center justify-center w-10 h-10 text-[#33302E] hover:text-[#0A5E66] transition-colors cursor-pointer"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onToggleSearch(!searchOpen)}
                aria-expanded={searchOpen}
                aria-label={searchOpen ? 'Đóng tìm kiếm' : 'Mở tìm kiếm bài viết'}
                className={`inline-flex items-center justify-center w-10 h-10 transition-colors cursor-pointer ${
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
                onClick={onGoHome}
                className="font-serif font-black text-2xl sm:text-3xl lg:text-[38px] tracking-[0.06em] leading-none text-[#000000] hover:text-[#66605C] transition-colors cursor-pointer whitespace-nowrap"
              >
                {siteConfig.brand.wordmark}
              </button>
            </div>

            {/* Right CTAs */}
            <div className="flex items-center justify-end gap-3 sm:gap-4">
              <a
                href={siteConfig.navLinks.zalo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center text-xs lg:text-sm font-semibold text-[#33302E] hover:text-[#0A5E66] transition-colors whitespace-nowrap shrink-0"
              >
                {siteConfig.navLinks.zalo.label}
              </a>
              <a
                href={siteConfig.navLinks.newsletter.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-3 sm:px-4 py-2 text-xs lg:text-sm font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
              >
                {siteConfig.navLinks.newsletter.label}
              </a>
            </div>
          </div>
        </div>

        {/* Row 2: Desktop Horizontal Section Tabs with #0A5E66 Active Underline */}
        <nav
          aria-label="Chuyên mục chính"
          className="hidden lg:block border-b border-[#CCC1B7] bg-[#FFF1E5]"
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center gap-7">
            {siteConfig.navSections.map((section) => {
              const isActive = !isReadingArticle && activeSection === section;
              return (
                <button
                  key={section}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectSection(section)}
                  className={`py-3 text-[13px] font-semibold tracking-wide transition-colors border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0A5E66] border-[#0A5E66]'
                      : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                  }`}
                >
                  {section}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Expandable Inline Search Bar (when not in sticky compact bar) */}
        {searchOpen && !isCompactSticky && (
          <div className="bg-[#FFF1E5] border-b border-[#CCC1B7]">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-3">
              <div className="max-w-2xl mx-auto flex items-center gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[#66605C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Tìm kiếm bài phân tích theo tiêu đề, chuyên mục, mã cổ phiếu..."
                    aria-label="Tìm kiếm bài viết HP News"
                    className="w-full h-10 pl-9 pr-9 bg-[#FFFFFF] border border-[#CCC1B7] text-sm text-[#33302E] placeholder:text-[#66605C]/75 focus:border-[#0A5E66]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#66605C] hover:text-[#000000] cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {searchQuery.trim() && (
                  <span className="font-mono text-xs tabular-nums text-[#66605C] whitespace-nowrap shrink-0">
                    {matchCount} kết quả
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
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
                onClick={onGoHome}
                className="pl-1 font-serif font-black text-lg tracking-[0.06em] text-[#000000] hover:text-[#66605C] cursor-pointer whitespace-nowrap"
              >
                {siteConfig.brand.wordmark}
              </button>
            </div>

            {/* Center: Compact Desktop Sections */}
            <nav aria-label="Điều hướng nhanh chuyên mục" className="hidden lg:flex items-center gap-5">
              {siteConfig.navSections.map((section) => {
                const isActive = !isReadingArticle && activeSection === section;
                return (
                  <button
                    key={section}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSection(section)}
                    className={`h-12 inline-flex items-center text-xs font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'text-[#0A5E66] border-[#0A5E66]'
                        : 'text-[#33302E] border-transparent hover:text-[#0A5E66]'
                    }`}
                  >
                    {section}
                  </button>
                );
              })}
            </nav>

            {/* Right: Compact Subscribe CTA */}
            <div className="flex items-center gap-3 shrink-0">
              <a
                href={siteConfig.navLinks.zalo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center text-xs font-semibold text-[#33302E] hover:text-[#0A5E66] whitespace-nowrap"
              >
                {siteConfig.navLinks.zalo.label}
              </a>
              <a
                href={siteConfig.navLinks.newsletter.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors whitespace-nowrap"
              >
                {siteConfig.navLinks.newsletter.label}
              </a>
            </div>
          </div>

          {/* Inline Search inside Compact Sticky Bar */}
          {searchOpen && (
            <div className="bg-[#FFF1E5] border-t border-[#CCC1B7]">
              <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5">
                <div className="max-w-2xl mx-auto flex items-center gap-3">
                  <div className="relative flex-1">
                    <Search
                      className="w-4 h-4 text-[#66605C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => onSearchChange(e.target.value)}
                      placeholder="Tìm kiếm bài viết theo tiêu đề, chuyên mục, mã cổ phiếu..."
                      aria-label="Tìm kiếm bài viết HP News"
                      className="w-full h-9 pl-9 pr-9 bg-[#FFFFFF] border border-[#CCC1B7] text-sm text-[#33302E] placeholder:text-[#66605C]/75 focus:border-[#0A5E66]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        aria-label="Xóa từ khóa tìm kiếm"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#66605C] hover:text-[#000000] cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  {searchQuery.trim() && (
                    <span className="font-mono text-xs tabular-nums text-[#66605C] whitespace-nowrap shrink-0">
                      {matchCount} kết quả
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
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
            <div className="px-5 h-16 flex items-center justify-between border-b border-[#CCC1B7]">
              <button
                type="button"
                onClick={() => {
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
                className="inline-flex items-center justify-center w-10 h-10 text-[#33302E] hover:text-[#0A5E66] cursor-pointer"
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

            {/* Section Links */}
            <nav aria-label="Chuyên mục trong menu" className="px-5 py-4 flex flex-col">
              <p className="text-[11px] font-semibold tracking-wider text-[#990F3D] mb-2">
                Chuyên mục
              </p>
              {siteConfig.navSections.map((section) => {
                const isActive = !isReadingArticle && activeSection === section;
                return (
                  <button
                    key={section}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleDrawerSelect(section)}
                    className={`w-full text-left py-3 border-b border-[#E6D9CE] text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                      isActive ? 'text-[#0A5E66]' : 'text-[#33302E] hover:text-[#0A5E66]'
                    }`}
                  >
                    <span>{section}</span>
                    {isActive && (
                      <span className="text-[11px] font-mono text-[#0A5E66]">Đang xem</span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Drawer CTA Block */}
            <div className="mt-auto p-5 bg-[#F2DFCE] border-t border-[#CCC1B7] space-y-2.5">
              <p className="font-serif text-sm font-bold text-[#000000]">
                Bản tin 08:00 Chủ Nhật
              </p>
              <p className="text-xs leading-relaxed text-[#66605C]">
                {siteConfig.brand.tagline}
              </p>
              <a
                href={siteConfig.navLinks.newsletter.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#262A33] hover:bg-[#515257] text-[#FFFFFF] transition-colors"
              >
                <span>{siteConfig.navLinks.newsletter.label} qua Substack</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
              <div className="flex items-center justify-between pt-1 text-xs font-semibold">
                <a
                  href={siteConfig.navLinks.zalo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#33302E] hover:text-[#0A5E66] inline-flex items-center gap-1"
                >
                  <span>{siteConfig.navLinks.zalo.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href={siteConfig.navLinks.openAccount.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#33302E] hover:text-[#0A5E66] inline-flex items-center gap-1"
                >
                  <span>{siteConfig.navLinks.openAccount.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
