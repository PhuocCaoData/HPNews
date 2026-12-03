import { memo, useEffect, useRef } from 'react';

const TRADINGVIEW_MINI_WIDGET_SCRIPT =
  'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js';

export interface TradingViewMiniChartProps {
  symbol: string;
  title?: string;
  dateRange?: '1D' | '1M' | '3M' | '12M' | '60M' | 'ALL';
  heightClass?: string;
}

function TradingViewMiniChartBase({
  symbol,
  title,
  dateRange = '1M',
  heightClass = 'h-[220px]',
}: TradingViewMiniChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const widgetHost = document.createElement('div');
    widgetHost.className = 'tradingview-widget-container__widget w-full h-full';
    container.appendChild(widgetHost);

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = TRADINGVIEW_MINI_WIDGET_SCRIPT;
    script.async = true;
    script.textContent = JSON.stringify({
      symbol,
      width: '100%',
      height: '100%',
      locale: 'vi_VN',
      dateRange,
      colorTheme: 'dark',
      isTransparent: true,
      autosize: true,
      largeChartUrl: '',
      chartOnly: false,
      noTimeScale: false,
    });

    container.appendChild(script);

    return () => {
      container.innerHTML = '';
    };
  }, [symbol, dateRange]);

  return (
    <div
      data-tv-symbol={symbol}
      aria-label={title ? `Biểu đồ TradingView ${title} (${symbol})` : `Biểu đồ TradingView ${symbol}`}
      className={`relative w-full max-w-full ${heightClass} bg-[#1E222A] border border-[#51555C] overflow-hidden`}
    >
      <div
        ref={containerRef}
        className="tradingview-widget-container w-full h-full"
      />
    </div>
  );
}

export const TradingViewMiniChart = memo(TradingViewMiniChartBase);
