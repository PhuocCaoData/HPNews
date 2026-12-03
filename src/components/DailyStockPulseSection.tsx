import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { dailyWatchlistGroups, type DailyWatchlistGroup, type NavSection } from '../config/siteConfig';
import { type UseRadarFeedState } from '../hooks/useRadarFeed';
import { radarItemToArchiveItem, type Archive7DaysScope } from '../utils/rolling7Days';
import { formatVietnameseDate, parseDateTimestamp } from '../utils/staticNewsLoader';

interface DailyStockPulseSectionProps {
  radarState: UseRadarFeedState;
  onSelectSection: (section: NavSection) => void;
  onOpenArchive7Days?: (scope: Archive7DaysScope) => void;
}

const TV_QUOTES_SRC = 'https://s3.tradingview.com/external-embedding/embed-widget-market-quotes.js';

function shortenExposure(snapshot?: string): string {
  if (!snapshot) return '';
  const first = snapshot.split(';')[0].trim();
  return first.length > 96 ? `${first.slice(0, 93).trim()}...` : first;
}

function TradingViewQuotesPanel({ group }: { group: DailyWatchlistGroup }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';
    const host = document.createElement('div');
    host.className = 'tradingview-widget-container__widget';
    el.appendChild(host);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = TV_QUOTES_SRC;
    script.async = true;
    script.textContent = JSON.stringify({
      width: '100%',
      height: 256,
      symbolsGroups: [{
        name: group.label,
        originalName: group.label,
        symbols: group.symbols.map((s) => ({ name: s.tvSymbol, displayName: s.displayName })),
      }],
      showSymbolLogo: true,
      isTransparent: true,
      colorTheme: 'light',
      locale: 'vi_VN',
    });
    el.appendChild(script);
    return () => { el.innerHTML = ''; };
  }, [group]);

  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden border border-[#CCC1B7] bg-[#FFFFFF]/55">
      <div ref={containerRef} className="tradingview-widget-container w-full max-w-full min-h-[256px]" />
    </div>
  );
}

export function DailyStockPulseSection({
  radarState,
  onSelectSection,
  onOpenArchive7Days,
}: DailyStockPulseSectionProps) {
  const [activeGroupId, setActiveGroupId] = useState<string>(dailyWatchlistGroups[0].id);
  const activeGroup = dailyWatchlistGroups.find((g) => g.id === activeGroupId) ?? dailyWatchlistGroups[0];

  const { allSignals, topSignals, updatedDateLabel } = useMemo(() => {
    const mapped = (radarState.feed?.items ?? [])
      .filter((it) => Boolean(it?.title?.trim()) && Array.isArray(it.tickers) && it.tickers.length > 0)
      .map((it) => {
        const ts = parseDateTimestamp(it.published_at || it.detected_at || undefined);
        return { ...it, ts, dateLabel: formatVietnameseDate(ts) || 'Hôm nay' };
      })
      .sort((a, b) => b.ts - a.ts);
    const updatedTs = parseDateTimestamp(radarState.feed?.updated_at);
    return {
      allSignals: mapped,
      topSignals: mapped.slice(0, 3),
      updatedDateLabel: formatVietnameseDate(updatedTs) || mapped[0]?.dateLabel || formatVietnameseDate(Date.now()),
    };
  }, [radarState.feed]);

  return (
    <div className="lg:col-span-3 lg:pr-6 lg:border-r lg:border-[#E6D9CE] min-w-0 space-y-6">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="text-xs font-bold tracking-wide text-[#990F3D]">Bảng giá 16 mã hạt nhân trong ngày</p>
          <span className="text-[11px] font-mono text-[#66605C]">TradingView · 0 đồng</span>
        </div>

        <div role="tablist" aria-label="Chọn nhóm ngành cổ phiếu hạt nhân" className="flex items-center gap-1.5 overflow-x-auto ft-no-scrollbar pb-2 mb-2 max-w-full">
          {dailyWatchlistGroups.map((group) => {
            const isActive = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveGroupId(group.id)}
                className={`shrink-0 whitespace-nowrap min-h-[38px] sm:min-h-0 px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                  isActive ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66] font-semibold' : 'bg-[#FFF1E5] text-[#33302E] border-[#CCC1B7] hover:border-[#0A5E66]'
                }`}
              >
                {group.label}
              </button>
            );
          })}
        </div>

        <TradingViewQuotesPanel group={activeGroup} />
      </div>

      <div className="pt-5 border-t border-[#E6D9CE]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-baseline gap-2 min-w-0">
            <h3 className="font-serif text-base font-bold text-[#000000]">Tín hiệu cổ phiếu mới nhất trong ngày</h3>
            <span className="text-[11px] font-mono text-[#66605C] tabular-nums">{updatedDateLabel}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {onOpenArchive7Days && (
              <button
                type="button"
                data-testid="archive-7d-stock-pulse"
                onClick={() =>
                  onOpenArchive7Days({
                    title: 'Nhịp đập Cổ phiếu trong ngày (7 ngày)',
                    subtitle: 'Tín hiệu cổ phiếu có mã tác động & phơi nhiễm BCTC',
                    items: allSignals.map(radarItemToArchiveItem),
                  })
                }
                className="text-xs font-semibold text-[#990F3D] hover:underline cursor-pointer whitespace-nowrap"
              >
                Xem thêm (7 ngày) →
              </button>
            )}
            <button type="button" onClick={() => onSelectSection('Phương pháp')} className="text-xs font-semibold text-[#0A5E66] hover:underline cursor-pointer whitespace-nowrap">
              Thư viện Phương pháp →
            </button>
          </div>
        </div>

        {radarState.loading && !radarState.feed ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => <div key={i} className="h-32 bg-[#F2E5D5] border border-[#E6D9CE] animate-pulse" />)}
          </div>
        ) : topSignals.length === 0 ? (
          <p className="text-xs text-[#66605C] py-3">Chưa có tín hiệu cổ phiếu mới trong ngày từ Radar Chính sách.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-0">
            {topSignals.map((item) => {
              const shortExp = shortenExposure(item.exposure_snapshot);
              const hasUrl = /^https?:\/\//i.test(item.source_url || '');
              return (
                <article key={item.id} className="pb-4 border-b border-[#E6D9CE] last:pb-0 last:border-b-0 md:pb-0 md:border-b-0 md:px-4 md:first:pl-0 md:last:pr-0 md:border-r md:last:border-r-0 flex flex-col justify-between min-w-0">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      {item.tickers.slice(0, 3).map((t) => (
                        <span key={t} className="px-1.5 py-0.5 text-[10.5px] font-mono font-bold bg-[#F2DFCE] text-[#990F3D] border border-[#CCC1B7]">{t}</span>
                      ))}
                      {item.tickers.length > 3 && <span className="text-[10.5px] font-mono text-[#66605C]">+{item.tickers.length - 3}</span>}
                      <span className="text-[11px] font-semibold text-[#0A5E66] truncate">{item.sector}</span>
                    </div>
                    {hasUrl ? (
                      <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="group block">
                        <h4 className="font-serif text-sm font-bold leading-snug text-[#000000] group-hover:text-[#66605C] transition-colors line-clamp-3">{item.title}</h4>
                      </a>
                    ) : (
                      <h4 className="font-serif text-sm font-bold leading-snug text-[#000000] line-clamp-3">{item.title}</h4>
                    )}
                    {shortExp && <p className="mt-2 font-mono text-[11px] leading-relaxed text-[#66605C] line-clamp-2 break-words">{shortExp}</p>}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#E6D9CE] flex items-center justify-between gap-2 text-[11px] text-[#66605C]">
                    <time className="font-mono tabular-nums">{item.dateLabel}</time>
                    {hasUrl && (
                      <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-[#0A5E66] hover:underline whitespace-nowrap">
                        <span>{item.source_name}</span>
                        <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
