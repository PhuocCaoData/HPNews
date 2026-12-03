import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, Search, X } from 'lucide-react';
import { foldVietnameseText, formatVnTimestamp, groupRolling7Days, type Archive7DayItem, type Archive7DaysScope } from '../utils/rolling7Days';

interface Archive7DaysDrawerProps {
  scope: Archive7DaysScope | null;
  onClose: () => void;
  onOpenArticle?: (articleId: string) => void;
}

function getImpactBadge(sign?: string): { label: string; cls: string } | null {
  if (!sign) return null;
  if (sign === '+') return { label: '+ Tích cực', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' };
  if (sign === '-') return { label: '- Tiêu cực', cls: 'bg-rose-50 text-rose-800 border-rose-300' };
  return { label: 'Mixed · Hỗn hợp', cls: 'bg-amber-50 text-amber-800 border-amber-300' };
}

function matchesQuery(item: Archive7DayItem, q: string): boolean {
  if (!q) return true;
  return foldVietnameseText(
    `${item.title} ${item.sector} ${item.sourceName} ${item.tickers.join(' ')} ${item.exposureSnapshot ?? ''} ${item.citation ?? ''} ${item.summary ?? ''}`
  ).includes(q);
}

export function Archive7DaysDrawer({ scope, onClose, onOpenArticle }: Archive7DaysDrawerProps) {
  const [query, setQuery] = useState('');
  const [selectedDayKey, setSelectedDayKey] = useState<string>('ALL');

  useEffect(() => { setQuery(''); setSelectedDayKey('ALL'); }, [scope]);
  useEffect(() => {
    if (!scope) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [scope, onClose]);

  const normQuery = useMemo(() => foldVietnameseText(query), [query]);
  const grouped = useMemo(
    () => (scope ? groupRolling7Days(scope.items.filter((it) => matchesQuery(it, normQuery))) : null),
    [scope, normQuery]
  );

  if (!scope || !grouped) return null;
  const visibleBuckets = selectedDayKey === 'ALL' ? grouped.buckets : grouped.buckets.filter((b) => b.key === selectedDayKey);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Lưu trữ 7 ngày: ${scope.title}`}
      data-testid="archive-7d-drawer"
      className="fixed inset-0 z-50 flex justify-end bg-[#000000]/50 overflow-hidden"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full sm:max-w-2xl h-full bg-[#FFF1E5] text-[#33302E] sm:border-l sm:border-[#CCC1B7] shadow-2xl flex flex-col min-w-0 overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-[#CCC1B7] bg-[#F7E8D8] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#990F3D]">
              <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cửa sổ 7 ngày gần nhất · UTC+7</span>
            </p>
            <h2 className="mt-1 font-serif text-lg sm:text-xl font-bold text-[#000000] break-words">{scope.title}</h2>
            <p className="mt-0.5 text-xs font-mono tabular-nums text-[#66605C]">
              {grouped.totalCount} tin trong 7 ngày{scope.subtitle ? ` · ${scope.subtitle}` : ''}
            </p>
          </div>
          <button
            type="button"
            data-testid="archive-7d-close"
            onClick={onClose}
            aria-label="Đóng ngăn kéo 7 ngày"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center bg-[#FFF1E5] hover:bg-[#262A33] text-[#33302E] hover:text-[#FFFFFF] border border-[#CCC1B7] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 sm:px-6 py-3 border-b border-[#E6D9CE] bg-[#FFF1E5] space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#66605C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              data-testid="archive-7d-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Lọc nhanh theo từ khóa hoặc mã cổ phiếu (VD: HPG, FPT, lãi suất)..."
              className="w-full min-w-0 h-10 pl-9 pr-3 bg-[#FFFFFF] border border-[#CCC1B7] text-xs sm:text-sm text-[#33302E] placeholder:text-[#66605C]/75 focus:outline-none focus:border-[#0A5E66]"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto ft-no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedDayKey('ALL')}
              className={`min-h-[36px] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                selectedDayKey === 'ALL' ? 'bg-[#262A33] text-[#FFFFFF] border-[#262A33]' : 'bg-[#F7E8D8] text-[#33302E] border-[#CCC1B7] hover:bg-[#F2DFCE]'
              }`}
            >
              Tất cả 7 ngày ({grouped.totalCount})
            </button>
            {grouped.buckets.map((bucket) => (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setSelectedDayKey(bucket.key)}
                className={`min-h-[36px] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  selectedDayKey === bucket.key ? 'bg-[#0A5E66] text-[#FFFFFF] border-[#0A5E66]' : 'bg-[#FFF1E5] text-[#66605C] border-[#CCC1B7] hover:border-[#0A5E66] hover:text-[#33302E]'
                }`}
              >
                {bucket.shortLabel} ({bucket.items.length})
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-6 min-w-0">
          {visibleBuckets.map((bucket) => (
            <section key={bucket.key} className="min-w-0">
              <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-[#CCC1B7]">
                <h3 className="font-serif text-sm sm:text-base font-bold text-[#000000]">{bucket.label}</h3>
                <span className="text-[11px] font-mono tabular-nums text-[#66605C]">{bucket.items.length} tin</span>
              </div>
              {bucket.items.length === 0 ? (
                <p className="p-3.5 bg-[#F7E8D8]/70 border border-[#E6D9CE] text-xs italic text-[#66605C]">
                  Không có biến động chính sách trọng yếu trong ngày này
                </p>
              ) : (
                <div className="space-y-3">
                  {bucket.items.map((item) => {
                    const badge = getImpactBadge(item.impactSign);
                    const snapLines = (item.exposureSnapshot || '').split(';').map((s) => s.trim()).filter(Boolean);
                    return (
                      <article key={item.id} className="min-w-0 bg-[#FDF7F1] border border-[#CCC1B7] p-3.5 sm:p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {badge ? <span className={`px-2 py-0.5 text-[11px] font-bold border ${badge.cls}`}>{badge.label}</span> : <span className="text-[11px] font-bold text-[#990F3D]">{item.sector}</span>}
                          <time className="text-[11px] font-mono tabular-nums text-[#66605C]">{formatVnTimestamp(item.timestamp)}</time>
                        </div>
                        {item.sourceUrl ? (
                          <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="block font-serif text-sm sm:text-base font-bold leading-snug text-[#000000] hover:text-[#0A5E66] break-words">{item.title}</a>
                        ) : (
                          <button type="button" onClick={() => { if (item.articleId) { onOpenArticle?.(item.articleId); onClose(); } }} className="block w-full text-left font-serif text-sm sm:text-base font-bold leading-snug text-[#000000] hover:text-[#0A5E66] break-words cursor-pointer">{item.title}</button>
                        )}
                        {item.tickers.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.tickers.map((tk) => (
                              <span key={tk} className="px-2 py-0.5 text-[11px] font-mono font-bold bg-[#F2DFCE] text-[#0A5E66] border border-[#D8C6B4]">{tk}</span>
                            ))}
                          </div>
                        )}
                        {snapLines.length > 0 ? (
                          <div className="p-2.5 bg-[#F7E8D8] border-l-[3px] border-[#0A5E66] space-y-1 overflow-hidden">
                            {snapLines.map((line, i) => <p key={i} className="text-[11px] font-mono leading-relaxed text-[#33302E] break-words">{line}</p>)}
                          </div>
                        ) : item.summary ? <p className="text-xs leading-relaxed text-[#66605C] break-words">{item.summary}</p> : null}
                        <div className="pt-2 border-t border-[#E6D9CE] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#66605C]">
                          <span className="font-mono break-all">{item.citation || item.sector}</span>
                          {item.sourceUrl ? (
                            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#0A5E66] hover:underline shrink-0">
                              <span>{item.sourceName}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </a>
                          ) : <span className="font-semibold text-[#0A5E66] shrink-0">{item.sourceName}</span>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
