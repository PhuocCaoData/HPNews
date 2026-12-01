import { useEffect, useState } from 'react';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import { siteConfig, type FTArticle } from '../config/siteConfig';
import { EditorialMedia } from './EditorialMedia';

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

  return (
    <div className="bg-[#FFF1E5] pb-20 lg:pb-12">
      {/* Reading Progress Bar (#0A5E66 FT Oxford Teal) pinned at the top edge */}
      <div
        role="progressbar"
        aria-label="Tiến độ đọc bài viết"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPercent}
        className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-[#E6D9CE] pointer-events-none"
      >
        <div
          className="h-full bg-[#0A5E66] origin-left will-change-transform"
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
            <div className="max-w-[65ch]">
              <p className="text-xs font-bold tracking-wide text-[#990F3D]">
                {article.kicker}
              </p>

              <h1 className="mt-2.5 font-serif text-2xl sm:text-3xl lg:text-[36px] font-bold leading-[1.2] text-[#000000] text-balance">
                {article.title}
              </h1>

              <p className="mt-4 text-base sm:text-[17px] leading-relaxed text-[#66605C]">
                {article.summary}
              </p>

              <div className="mt-5 pb-5 border-b border-[#CCC1B7] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#66605C]">
                <time className="font-mono tabular-nums">{article.date}</time>
                <span aria-hidden="true">·</span>
                <span>{article.category}</span>
              </div>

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
                      <figure
                        key={`chart-${idx}`}
                        className="my-7 bg-[#F2DFCE] border border-[#CCC1B7] p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#CCC1B7]">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#990F3D]">
                            <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>[Chart TradingView]</span>
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#33302E] tabular-nums">
                            {section.symbol}
                          </span>
                        </div>

                        <div className="mt-4 h-44 sm:h-52 bg-[#FFF1E5] border border-dashed border-[#CCC1B7] flex flex-col items-center justify-center px-4 text-center">
                          <p className="font-serif text-sm sm:text-base font-bold text-[#000000]">
                            {section.title}
                          </p>
                          <p className="mt-1.5 font-mono text-xs text-[#66605C]">
                            [Chart TradingView — Khung biểu đồ phân tích kỹ thuật &amp; vĩ mô]
                          </p>
                        </div>

                        <figcaption className="mt-3 text-xs leading-relaxed text-[#66605C]">
                          {section.caption}
                        </figcaption>
                      </figure>
                    );
                  }

                  return (
                    <p
                      key={`p-${idx}`}
                      className="mb-4 text-[16px] leading-[1.75] text-[#33302E]"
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
    </div>
  );
}
