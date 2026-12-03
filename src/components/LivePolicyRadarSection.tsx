import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Radio, RefreshCw } from 'lucide-react';
import { siteConfig } from '../config/siteConfig';
import { formatVnDateTime, type UseRadarFeedState } from '../hooks/useRadarFeed';
import { radarItemToArchiveItem, type Archive7DaysScope } from '../utils/rolling7Days';

interface LivePolicyRadarSectionProps {
  radarState: UseRadarFeedState;
  onOpenArchive7Days?: (scope: Archive7DaysScope) => void;
}

function getImpactBadge(sign: string): { label: string; cls: string } {
  if (sign === '+') return { label: '+ Tích cực', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
  if (sign === '-') return { label: '- Tiêu cực', cls: 'bg-rose-50 text-rose-800 border-rose-300' };
  return { label: 'Mixed · Hỗn hợp', cls: 'bg-amber-50 text-amber-800 border-amber-300' };
}

export function LivePolicyRadarSection({ radarState, onOpenArchive7Days }: LivePolicyRadarSectionProps) {
  const { feed, loading, isRefreshing, error, errorDetail, lastCheckedAt, refresh } = radarState;
  const [activeSector, setActiveSector] = useState<string>('Tất cả');

  const sectorTabs = useMemo(() => {
    const items = feed?.items ?? [];
    const counts = new Map<string, number>();
    for (const it of items) {
      const sec = it.sector || 'Vĩ mô & Chính sách';
      counts.set(sec, (counts.get(sec) ?? 0) + 1);
    }
    return [{ name: 'Tất cả', count: items.length }, ...Array.from(counts.entries()).map(([name, count]) => ({ name, count }))];
  }, [feed]);

  useEffect(() => {
    if (activeSector !== 'Tất cả' && !sectorTabs.some((t) => t.name === activeSector)) setActiveSector('Tất cả');
  }, [activeSector, sectorTabs]);

  const visibleItems = useMemo(() => {
    const items = feed?.items ?? [];
    return activeSector === 'Tất cả' ? items : items.filter((it) => (it.sector || 'Vĩ mô & Chính sách') === activeSector);
  }, [feed, activeSector]);

  const renderRefreshButton = (testId: string) => (
    <button
      type="button"
      data-testid={testId}
      onClick={() => void refresh(true)}
      disabled={isRefreshing}
      className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-semibold bg-[#262A33] hover:bg-[#3E434E] disabled:opacity-60 text-[#FFFFFF] transition-colors cursor-pointer shrink-0"
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
      <span>{isRefreshing ? 'Đang tải...' : 'Làm mới ngay'}</span>
    </button>
  );

  return (
    <section aria-label="Live Policy-to-P&L Radar" className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-9 border-b border-[#CCC1B7]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#CCC1B7]">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#990F3D]">
            <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Live Policy-to-P&amp;L Radar</span>
          </p>
          <h2 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-[#000000]">
            Tín hiệu Chính sách &amp; Phơi nhiễm BCTC Hạt nhân
          </h2>
          <p className="mt-1 text-xs text-[#66605C] font-mono tabular-nums break-words">
            {feed?.updated_at ? `Cập nhật: ${formatVnDateTime(feed.updated_at)} (UTC+7)` : 'Đang đồng bộ feed...'}
            {lastCheckedAt ? ` · Kiểm tra lúc ${lastCheckedAt}` : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {onOpenArchive7Days && (
            <button
              type="button"
              data-testid="archive-7d-radar"
              onClick={() =>
                onOpenArchive7Days({
                  title: activeSector === 'Tất cả' ? 'Live Policy-to-P&L Radar' : `Live Policy-to-P&L Radar · ${activeSector}`,
                  subtitle: 'Tín hiệu Chính sách & Phơi nhiễm BCTC',
                  items: visibleItems.map(radarItemToArchiveItem),
                })
              }
              className="min-h-[40px] px-3 py-2 inline-flex items-center text-xs font-semibold text-[#0A5E66] bg-[#F7E8D8] hover:bg-[#0A5E66] hover:text-[#FFFFFF] border border-[#0A5E66] transition-colors cursor-pointer whitespace-nowrap"
            >
              Xem thêm (7 ngày) →
            </button>
          )}
          {renderRefreshButton('radar-refresh-header')}
        </div>
      </div>

      {loading && !feed && !error && (
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1].map((k) => <div key={k} className="h-44 bg-[#F2E5D5] border border-[#E6D9CE] animate-pulse" />)}
        </div>
      )}

      {error && (
        <div className="mt-5 p-5 bg-[#F7E8D8] border border-[#CCC1B7] text-center space-y-2.5">
          <p className="text-sm font-semibold text-[#33302E]">
            Không thể tải dữ liệu Radar mới nhất — vui lòng bấm Làm mới ngay
          </p>
          {errorDetail && <p className="text-[11px] font-mono text-[#990F3D] break-words">Chi tiết kỹ thuật: {errorDetail}</p>}
          <div className="pt-1 flex justify-center">{renderRefreshButton('radar-refresh-error')}</div>
        </div>
      )}

      {!loading && !error && feed && (
        <>
          <div className="mt-4 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto flex items-center gap-2 pb-1">
            {sectorTabs.map((tab) => (
              <button
                key={tab.name}
                type="button"
                onClick={() => setActiveSector(tab.name)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  activeSector === tab.name ? 'bg-[#262A33] text-[#FFFFFF] border-[#262A33]' : 'bg-[#F7E8D8] text-[#33302E] border-[#CCC1B7] hover:bg-[#F2DFCE]'
                }`}
              >
                {tab.name} ({tab.count})
              </button>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleItems.map((item) => {
              const badge = getImpactBadge(item.impact_sign);
              const snapshotLines = (item.exposure_snapshot || '').split(';').map((s) => s.trim()).filter(Boolean);
              return (
                <article key={item.id} className="min-w-0 bg-[#FDF7F1] border border-[#CCC1B7] p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`px-2 py-0.5 text-[11px] font-bold border ${badge.cls}`}>{badge.label}</span>
                      <time className="text-[11px] font-mono tabular-nums text-[#66605C]">{formatVnDateTime(item.published_at || item.detected_at)}</time>
                    </div>
                    <h3 className="mt-2.5 font-serif text-base sm:text-lg font-bold leading-snug text-[#000000] break-words">{item.title}</h3>
                    {item.tickers.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {item.tickers.map((tk) => (
                          <span key={tk} className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#F2DFCE] text-[#0A5E66] border border-[#D8C6B4]">{tk}</span>
                        ))}
                      </div>
                    )}
                    <div className="mt-3 p-3 bg-[#F7E8D8] border-l-[3px] border-[#0A5E66] space-y-1 overflow-hidden">
                      {snapshotLines.length > 0 ? snapshotLines.map((line, idx) => (
                        <p key={idx} className="text-xs font-mono leading-relaxed text-[#33302E] break-words">{line}</p>
                      )) : <p className="text-xs font-mono text-[#66605C]">N/A</p>}
                    </div>
                  </div>
                  <div className="pt-2.5 border-t border-[#E6D9CE] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66605C]">
                    <span className="font-mono break-all">{item.citation}</span>
                    <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#0A5E66] hover:underline shrink-0">
                      <span>{item.source_name}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <p className="mt-5 p-3 bg-[#F2DFCE]/70 border border-[#CCC1B7] text-[11px] leading-relaxed text-[#66605C]">
        {feed?.disclaimer || siteConfig.disclaimer}
      </p>
    </section>
  );
}
