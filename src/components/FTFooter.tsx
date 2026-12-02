import { ArrowUpRight } from 'lucide-react';
import { siteConfig, type NavSection } from '../config/siteConfig';

interface FTFooterProps {
  onSelectSection: (section: NavSection) => void;
  onGoHome: () => void;
}

export function FTFooter({ onSelectSection, onGoHome }: FTFooterProps) {
  return (
    <footer className="bg-[#262A33] text-[#FFFFFF] border-t border-[#51555C]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[#51555C]">
          {/* Col 1: Brand & Editorial Identity */}
          <div className="md:col-span-5">
            <button
              type="button"
              onClick={onGoHome}
              className="font-serif font-black text-2xl tracking-[0.06em] text-[#FFFFFF] hover:text-[#A8AAAD] transition-colors cursor-pointer"
            >
              {siteConfig.brand.wordmark}
            </button>
            <p className="mt-3 text-sm leading-relaxed text-[#A8AAAD] max-w-md">
              {siteConfig.brand.tagline}
            </p>
          </div>

          {/* Col 2: Chuyên mục */}
          <div className="md:col-span-3">
            <p className="text-xs font-bold tracking-wider text-[#FFFFFF] pb-2 border-b border-[#51555C]">
              Chuyên mục
            </p>
            <ul className="mt-2 lg:mt-3 space-y-0.5 lg:space-y-2 text-sm">
              {siteConfig.mainNavItems.map((item) => (
                <li key={item.id}>
                  {item.externalUrl ? (
                    <a
                      href={
                        item.id === 'chuyen-sau'
                          ? siteConfig.ctaLinks.footer.chuyenSau
                          : item.externalUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors"
                    >
                      <span>{item.label}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => item.section && onSelectSection(item.section)}
                      className="min-h-[44px] lg:min-h-0 inline-flex items-center text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Kênh kết nối & Bản tin */}
          <div className="md:col-span-4">
            <p className="text-xs font-bold tracking-wider text-[#FFFFFF] pb-2 border-b border-[#51555C]">
              Bản tin &amp; Kết nối
            </p>
            <ul className="mt-2 lg:mt-3 space-y-0.5 lg:space-y-2.5 text-sm">
              <li>
                <a
                  href={siteConfig.ctaLinks.footer.newsletter}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors"
                >
                  <span>{siteConfig.navLinks.newsletter.label} 08:00 Chủ Nhật (Substack)</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.ctaLinks.footer.zalo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors"
                >
                  <span>Vào {siteConfig.navLinks.zalo.label} trao đổi thị trường</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={siteConfig.ctaLinks.footer.openAccount}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] lg:min-h-0 inline-flex items-center gap-1 text-[#A8AAAD] hover:text-[#FFFFFF] transition-colors"
                >
                  <span>Hỗ trợ {siteConfig.navLinks.openAccount.label} Chứng khoán</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="pt-6 space-y-3">
          <div className="border border-[#51555C] p-4 bg-[#1E222A]">
            <p className="text-xs leading-[1.65] lg:leading-relaxed text-[#A8AAAD]">{siteConfig.disclaimer}</p>
          </div>
          <p className="text-xs text-[#A8AAAD]">
            © {new Date().getFullYear()} {siteConfig.brand.name}
          </p>
        </div>
      </div>
    </footer>
  );
}
