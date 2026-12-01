import { siteConfig } from '../config/siteConfig';

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void;
  }
}

/**
 * Khởi tạo Microsoft Clarity khi người dùng điền Project ID thật trong src/config/siteConfig.ts.
 * Bỏ qua hoàn toàn nếu clarityProjectId đang để trống "".
 */
export function initMicrosoftClarity(): void {
  const projectId = siteConfig.brand.clarityProjectId.trim();
  if (!projectId) {
    return;
  }

  if (document.getElementById('microsoft-clarity-script')) {
    return;
  }

  const clarityFn = function (...args: unknown[]) {
    const fn = clarityFn as typeof clarityFn & { q?: unknown[][] };
    fn.q = fn.q || [];
    fn.q.push(args);
  };

  window.clarity = window.clarity || clarityFn;

  const script = document.createElement('script');
  script.id = 'microsoft-clarity-script';
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${encodeURIComponent(projectId)}`;
  document.head.appendChild(script);
}
