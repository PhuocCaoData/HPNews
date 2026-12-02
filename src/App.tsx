import { useEffect, useMemo, useRef, useState } from 'react';
import { FTArticleReader } from './components/FTArticleReader';
import { FTFooter } from './components/FTFooter';
import { FTFrontPage } from './components/FTFrontPage';
import { FTHeader } from './components/FTHeader';
import {
  siteConfig,
  type FTArticle,
  type NavSection,
} from './config/siteConfig';
import { useSubstackFeed } from './hooks/useSubstackFeed';
import { initMicrosoftClarity } from './utils/clarity';

function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('Trang chủ');
  const [selectedIndustryId, setSelectedIndustryId] = useState<string>(
    siteConfig.industryFeeds[0].id
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeArticleId, setActiveArticleId] = useState<string | null>(null);

  const feedScrollYRef = useRef(0);
  const substackFeed = useSubstackFeed();

  useEffect(() => {
    document.title = `${siteConfig.brand.name} — Tài chính, Vĩ mô & Phân tích Độc lập`;
    initMicrosoftClarity();
  }, []);

  const normalizedQuery = useMemo(() => normalizeVietnamese(searchQuery), [searchQuery]);

  const filteredArticles: FTArticle[] = useMemo(() => {
    return substackFeed.allArticles.filter((article) => {
      const sectionMatches =
        activeSection === 'Trang chủ' || article.category === activeSection;
      const searchMatches =
        normalizedQuery.length === 0 ||
        normalizeVietnamese(article.title).includes(normalizedQuery) ||
        normalizeVietnamese(article.kicker).includes(normalizedQuery) ||
        normalizeVietnamese(article.summary).includes(normalizedQuery) ||
        normalizeVietnamese(article.category).includes(normalizedQuery) ||
        normalizeVietnamese(article.chartSymbol ?? '').includes(normalizedQuery);
      return sectionMatches && searchMatches;
    });
  }, [substackFeed.allArticles, activeSection, normalizedQuery]);

  const mostReadArticles: FTArticle[] = useMemo(() => {
    const heroIds = new Set<string>([
      substackFeed.bigReadArticle.id,
      substackFeed.leadArticle.id,
      ...substackFeed.leftSubArticles.map((a) => a.id),
      ...substackFeed.editorsPicks.map((a) => a.id),
    ]);

    return [...substackFeed.allArticles]
      .filter((article) => !heroIds.has(article.id))
      .sort((a, b) => (a.mostReadRank ?? 99) - (b.mostReadRank ?? 99))
      .slice(0, 5);
  }, [
    substackFeed.allArticles,
    substackFeed.bigReadArticle.id,
    substackFeed.leadArticle.id,
    substackFeed.leftSubArticles,
    substackFeed.editorsPicks,
  ]);

  const activeArticle: FTArticle | null = useMemo(
    () => substackFeed.allArticles.find((item) => item.id === activeArticleId) ?? null,
    [substackFeed.allArticles, activeArticleId]
  );

  const relatedArticles: FTArticle[] = useMemo(() => {
    if (!activeArticle) return [];
    const byId = new Map(siteConfig.articles.map((item) => [item.id, item]));
    const resolved = activeArticle.relatedIds
      .map((id) => byId.get(id))
      .filter((item): item is FTArticle => item !== undefined && item.id !== activeArticle.id);

    if (resolved.length >= 3) {
      return resolved.slice(0, 3);
    }

    const fallback = siteConfig.articles.filter(
      (item) => item.id !== activeArticle.id && !resolved.some((r) => r.id === item.id)
    );
    return [...resolved, ...fallback].slice(0, 3);
  }, [activeArticle]);

  const handleOpenArticle = (articleId: string) => {
    if (!activeArticleId) {
      feedScrollYRef.current = window.scrollY;
    }
    setActiveArticleId(articleId);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleBackHome = () => {
    setActiveArticleId(null);
    requestAnimationFrame(() => {
      window.scrollTo({ top: feedScrollYRef.current, behavior: 'auto' });
    });
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveSection(section);
    setActiveArticleId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectIndustry = (industryId: string) => {
    setSelectedIndustryId(industryId);
    setActiveSection('Ngành');
    setSearchQuery('');
    setSearchOpen(false);
    setActiveArticleId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    if (activeArticleId) {
      setActiveArticleId(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleGoHome = () => {
    setActiveSection('Trang chủ');
    setSearchQuery('');
    setSearchOpen(false);
    setActiveArticleId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setActiveSection('Trang chủ');
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF1E5] text-[#33302E]">
      <FTHeader
        activeSection={activeSection}
        selectedIndustryId={selectedIndustryId}
        searchQuery={searchQuery}
        searchOpen={searchOpen}
        isReadingArticle={Boolean(activeArticle)}
        matchCount={filteredArticles.length}
        onSelectSection={handleSelectSection}
        onSelectIndustry={handleSelectIndustry}
        onSearchChange={handleSearchChange}
        onToggleSearch={setSearchOpen}
        onOpenArticle={handleOpenArticle}
        onGoHome={handleGoHome}
      />

      <main className="flex-1">
        {activeArticle ? (
          <FTArticleReader
            article={activeArticle}
            relatedArticles={relatedArticles}
            mostReadArticles={mostReadArticles}
            onBackHome={handleBackHome}
            onSelectArticle={handleOpenArticle}
          />
        ) : (
          <FTFrontPage
            activeSection={activeSection}
            selectedIndustryId={selectedIndustryId}
            searchQuery={searchQuery}
            filteredArticles={filteredArticles}
            mostReadArticles={mostReadArticles}
            bigReadArticle={substackFeed.bigReadArticle}
            leadArticle={substackFeed.leadArticle}
            leftSubArticles={substackFeed.leftSubArticles}
            editorsPicks={substackFeed.editorsPicks}
            onOpenArticle={handleOpenArticle}
            onSelectSection={handleSelectSection}
            onResetFilters={handleResetFilters}
          />
        )}
      </main>

      <FTFooter onSelectSection={handleSelectSection} onGoHome={handleGoHome} />
    </div>
  );
}
