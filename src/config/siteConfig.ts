/**
 * Single Source of Truth cho toàn bộ dữ liệu bài viết, thanh ticker,
 * nguồn RSS Substack, tham số UTM và liên kết điều hướng của HP News.
 * Chỉ cần chỉnh sửa file này để thay đổi link, bài viết hoặc cấu hình.
 */

export type NavSection =
  | 'Trang chủ'
  | 'Vĩ mô'
  | 'Ngành'
  | 'Cổ phiếu'
  | 'Phương pháp'
  | 'Góc nhìn';

export type ArticleCategory = Exclude<NavSection, 'Trang chủ'>;

export interface MarketTickerItem {
  id: string;
  name: string;
  value: string;
  change: string;
  status: 'up' | 'down';
}

export interface NavActionLink {
  label: string;
  url: string;
}

export interface MainNavItem {
  id: string;
  label: string;
  section?: NavSection;
  hasIndustryDropdown?: boolean;
  externalUrl?: string;
}

export type ArticleContentSection =
  | {
      type: 'heading';
      text: string;
    }
  | {
      type: 'paragraph';
      text: string;
    }
  | {
      type: 'chart';
      symbol: string;
      title: string;
      caption: string;
    };

export interface ArticleImageMeta {
  src?: string;
  alt: string;
  caption: string;
  label: string;
}

export interface IndustryGroup {
  id: string;
  label: string;
  industryIds: string[];
}

export interface IndustryFeed {
  id: string;
  name: string;
  tickers: string[];
  officialLabels: string[];
  vnQuery: string;
  intlQuery?: string;
}

export interface DailyWatchlistSymbol {
  ticker: string;
  tvSymbol: string;
  displayName: string;
}

export interface DailyWatchlistGroup {
  id: string;
  label: string;
  symbols: readonly DailyWatchlistSymbol[];
}

export interface ChartPresetItem {
  symbol: string;
  label: string;
  subtitle: string;
  dateRange?: '1D' | '1M' | '3M' | '12M' | '60M' | 'ALL';
}

export interface SectorChartPreset {
  id: string;
  name: string;
  industryIds: readonly string[];
  items: readonly ChartPresetItem[];
}

export interface ChartPresetsConfig {
  macro: {
    label: string;
    subtitle: string;
    items: readonly ChartPresetItem[];
  };
  sectors: readonly SectorChartPreset[];
}

export interface FTArticle {
  id: string;
  slug: string;
  kicker: string;
  title: string;
  summary: string;
  category: ArticleCategory;
  author: string;
  date: string;
  publishedAt?: number;
  readTime: string;
  isLead?: boolean;
  isBigRead?: boolean;
  isEditorsPick?: boolean;
  isChartSpotlight?: boolean;
  chartSymbol?: string;
  price?: string;
  changePercent?: number;
  series?: number[];
  timeframe?: string;
  updatedLabel?: string;
  chartUrl?: string;
  mostReadRank?: number;
  externalUrl?: string;
  sourceDomain?: string;
  imagePlaceholder: ArticleImageMeta;
  relatedIds: string[];
  contentSections: ArticleContentSection[];
}

export const substackUrl = 'https://hpnews.substack.com';
export const substackRssUrl = 'https://hpnews.substack.com/feed';
export const defaultUtm = 'utm_source=hpnews_web&utm_medium=feed&utm_campaign=daily';

export interface UtmTrackingOptions {
  medium: string;
  campaign: string;
  content: string;
  source?: string;
}

export function buildTrackedUrl(
  baseUrl: string,
  { medium, campaign, content, source = 'hpnews_web' }: UtmTrackingOptions
): string {
  const url = new URL(baseUrl);
  url.searchParams.set('utm_source', source);
  url.searchParams.set('utm_medium', medium);
  url.searchParams.set('utm_campaign', campaign);
  url.searchParams.set('utm_content', content);
  return url.toString();
}

function appendDefaultUtm(baseUrl: string, extraParams = ''): string {
  const separator = baseUrl.includes('?') ? '&' : '?';
  const suffix = extraParams ? `${defaultUtm}&${extraParams}` : defaultUtm;
  return `${baseUrl}${separator}${suffix}`;
}

export function buildGoogleNewsRssUrl(
  query: string,
  locale: 'vn' | 'intl' = 'vn'
): string {
  if (locale === 'intl') {
    return `https://news.google.com/rss/search?q=${encodeURIComponent(
      query
    )}&hl=en-US&gl=US&ceid=US:en`;
  }
  return `https://news.google.com/rss/search?q=${encodeURIComponent(
    query
  )}&hl=vi&gl=VN&ceid=VN:vi`;
}

export const industryFeeds: IndustryFeed[] = [
  {
    id: 'hang-khong',
    name: 'Hàng không',
    tickers: ['HVN', 'VJC', 'ACV', 'AST'],
    officialLabels: ['caa.gov.vn', 'vietnamairport.vn', 'baochinhphu.vn', 'iata.org', 'icao.int'],
    vnQuery:
      '(site:caa.gov.vn OR site:vietnamairport.vn OR site:baochinhphu.vn OR site:baoxaydung.com.vn) ("hàng không" OR "sân bay" OR "đường bay") when:180d',
    intlQuery: '(site:iata.org OR site:icao.int) aviation when:180d',
  },
  {
    id: 'hoa-chat',
    name: 'Hóa chất',
    tickers: ['DGC', 'CSV', 'BFC', 'DDV'],
    officialLabels: ['cuchoachat.gov.vn', 'vinachem.com.vn', 'congthuong.vn', 'moit.gov.vn', 'icis.com'],
    vnQuery:
      '(site:cuchoachat.gov.vn OR site:vinachem.com.vn OR site:moit.gov.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("hóa chất" OR "phốt pho" OR "xút" OR "axit") when:180d',
    intlQuery: 'site:icis.com (chemicals OR phosphorus OR caustic OR Asia) when:180d',
  },
  {
    id: 'ngan-hang',
    name: 'Ngân hàng',
    tickers: ['VCB', 'BID', 'CTG', 'TCB', 'MBB', 'ACB'],
    officialLabels: ['sbv.gov.vn', 'thoibaonganhang.vn', 'thoibaotaichinhvietnam.vn', 'imf.org', 'bis.org'],
    vnQuery:
      '(site:sbv.gov.vn OR site:thoibaonganhang.vn OR site:thoibaotaichinhvietnam.vn OR site:baochinhphu.vn) ("ngân hàng" OR "tín dụng" OR "lãi suất" OR "tỷ giá") when:180d',
    intlQuery: '(site:imf.org OR site:bis.org) (Vietnam OR banking OR interest) when:180d',
  },
  {
    id: 'nhua',
    name: 'Nhựa',
    tickers: ['BMP', 'NTP', 'AAA', 'APH'],
    officialLabels: ['vpas.vn', 'congthuong.vn', 'moit.gov.vn', 'icis.com', 'plasticseurope.org'],
    vnQuery:
      '(site:vpas.vn OR site:moit.gov.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("ngành nhựa" OR "hạt nhựa" OR "sản phẩm nhựa" OR "bao bì nhựa") when:180d',
    intlQuery: '(site:icis.com OR site:plasticseurope.org) (plastics OR polymer OR PVC OR resin) when:180d',
  },
  {
    id: 'dien',
    name: 'Điện',
    tickers: ['POW', 'REE', 'PC1', 'NT2', 'GEG'],
    officialLabels: ['evn.com.vn', 'nangluongvietnam.vn', 'congthuong.vn', 'baochinhphu.vn', 'iea.org'],
    vnQuery:
      '(site:evn.com.vn OR site:moit.gov.vn OR site:nangluongvietnam.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("điện lực" OR "Quy hoạch điện" OR "phụ tải" OR "giá điện" OR "điện gió" OR "điện khí") when:180d',
    intlQuery: 'site:iea.org (electricity OR power OR renewables OR Vietnam) when:180d',
  },
  {
    id: 'thep',
    name: 'Thép',
    tickers: ['HPG', 'HSG', 'NKG', 'VGS'],
    officialLabels: ['vsa.com.vn', 'congthuong.vn', 'moit.gov.vn', 'worldsteel.org', 'mysteel.net'],
    vnQuery:
      '(site:vsa.com.vn OR site:moit.gov.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("ngành thép" OR "thép" OR "HRC" OR "chống bán phá giá") when:180d',
    intlQuery: '(site:worldsteel.org OR site:mysteel.net) (steel OR HRC OR crude steel) when:180d',
  },
  {
    id: 'van-tai-bien',
    name: 'Vận tải biển',
    tickers: ['GMD', 'HAH', 'VOS', 'PVT'],
    officialLabels: ['vinamarine.gov.vn', 'vla.com.vn', 'baochinhphu.vn', 'imo.org', 'drewry.co.uk'],
    vnQuery:
      '(site:vinamarine.gov.vn OR site:vla.com.vn OR site:baochinhphu.vn OR site:congthuong.vn) ("vận tải biển" OR "cảng biển" OR "hàng hải" OR "container" OR "logistics") when:180d',
    intlQuery: '(site:imo.org OR site:drewry.co.uk) (shipping OR container OR maritime OR freight) when:180d',
  },
  {
    id: 'xay-dung',
    name: 'Xây dựng',
    tickers: ['CTD', 'VCG', 'HHV', 'FCN', 'LCG'],
    officialLabels: ['moc.gov.vn', 'baoxaydung.com.vn', 'vacc.vn', 'gso.gov.vn', 'baochinhphu.vn'],
    vnQuery:
      '(site:moc.gov.vn OR site:xaydung.gov.vn OR site:baoxaydung.com.vn OR site:vacc.vn OR site:gso.gov.vn OR site:baochinhphu.vn) ("đầu tư công" OR "hạ tầng" OR "xây dựng" OR "cao tốc" OR "vật liệu xây dựng") when:180d',
    intlQuery: '(site:worldbank.org OR site:adb.org) (Vietnam infrastructure OR construction) when:180d',
  },
  {
    id: 'bat-dong-san',
    name: 'Bất động sản',
    tickers: ['VHM', 'NLG', 'KDH', 'PDR', 'DXG'],
    officialLabels: ['moc.gov.vn', 'reatimes.vn', 'baoxaydung.com.vn', 'cbre.com.vn', 'savills.com.vn'],
    vnQuery:
      '(site:moc.gov.vn OR site:reatimes.vn OR site:baoxaydung.com.vn OR site:baochinhphu.vn OR site:cbre.com.vn OR site:savills.com.vn) ("bất động sản" OR "nhà ở" OR "đất đai" OR "khu công nghiệp") when:180d',
    intlQuery: '(site:cbre.com OR site:savills.com) (Vietnam real estate OR property) when:180d',
  },
  {
    id: 'bia',
    name: 'Bia',
    tickers: ['SAB', 'BHN', 'SMB'],
    officialLabels: ['vba.com.vn', 'douongvietnam.vn', 'thoibaotaichinhvietnam.vn', 'congthuong.vn'],
    vnQuery:
      '(site:vba.com.vn OR site:douongvietnam.vn OR site:mof.gov.vn OR site:thoibaotaichinhvietnam.vn OR site:congthuong.vn) ("bia" OR "đồ uống" OR "thuế tiêu thụ đặc biệt") when:180d',
  },
  {
    id: 'ca-tra',
    name: 'Cá tra',
    tickers: ['VHC', 'ANV', 'IDI', 'ASM'],
    officialLabels: ['vasep.com.vn', 'nongnghiep.vn', 'mard.gov.vn', 'undercurrentnews.com'],
    vnQuery:
      '(site:vasep.com.vn OR site:tongcucthuysan.gov.vn OR site:mard.gov.vn OR site:nongnghiep.vn OR site:congthuong.vn) ("cá tra" OR "thủy sản" OR "xuất khẩu cá tra") when:180d',
    intlQuery: 'site:undercurrentnews.com (pangasius OR Vietnam seafood) when:180d',
  },
  {
    id: 'det-may',
    name: 'Dệt may',
    tickers: ['TNG', 'MSH', 'VGT', 'STK', 'GIL'],
    officialLabels: ['vietnamtextile.org.vn', 'vinatex.com.vn', 'congthuong.vn', 'just-style.com'],
    vnQuery:
      '(site:vietnamtextile.org.vn OR site:vinatex.com.vn OR site:moit.gov.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("dệt may" OR "may mặc" OR "xơ sợi" OR "xuất khẩu dệt may") when:180d',
    intlQuery: 'site:just-style.com (Vietnam apparel OR textile OR garment) when:180d',
  },
  {
    id: 'phan-bon',
    name: 'Phân bón',
    tickers: ['DPM', 'DCM', 'LAS', 'BFC'],
    officialLabels: ['vinachem.com.vn', 'nongnghiep.vn', 'thoibaotaichinhvietnam.vn', 'congthuong.vn'],
    vnQuery:
      '(site:vinachem.com.vn OR site:ppd.gov.vn OR site:mard.gov.vn OR site:nongnghiep.vn OR site:thoibaotaichinhvietnam.vn OR site:congthuong.vn) ("phân bón" OR "ure" OR "đạm" OR "NPK" OR "thuế VAT") when:180d',
    intlQuery: '(site:icis.com OR site:fao.org) (fertilizer OR urea OR phosphate) when:180d',
  },
  {
    id: 'cao-su',
    name: 'Cao su',
    tickers: ['GVR', 'PHR', 'DPR', 'TRC', 'DRI'],
    officialLabels: ['vra.com.vn', 'vrg.vn', 'nongnghiep.vn', 'anrpc.org'],
    vnQuery:
      '(site:vra.com.vn OR site:vrg.vn OR site:mard.gov.vn OR site:nongnghiep.vn OR site:congthuong.vn) ("cao su" OR "mủ cao su" OR "xuất khẩu cao su") when:180d',
    intlQuery: 'site:anrpc.org (rubber OR natural rubber) when:180d',
  },
  {
    id: 'chan-nuoi',
    name: 'Chăn nuôi',
    tickers: ['DBC', 'BAF', 'HAG', 'MML'],
    officialLabels: ['hoichannuoi.vn', 'cucthuy.gov.vn', 'nongnghiep.vn', 'fao.org'],
    vnQuery:
      '(site:hoichannuoi.vn OR site:cucthuy.gov.vn OR site:mard.gov.vn OR site:nongnghiep.vn OR site:baochinhphu.vn) ("chăn nuôi" OR "giá heo hơi" OR "thịt lợn" OR "thức ăn chăn nuôi") when:180d',
    intlQuery: 'site:fao.org (livestock OR pork OR meat price OR feed) when:180d',
  },
  {
    id: 'chung-khoan',
    name: 'Chứng khoán',
    tickers: ['SSI', 'VCI', 'HCM', 'VND', 'MBS', 'FTS'],
    officialLabels: ['ssc.gov.vn', 'hsx.vn', 'hnx.vn', 'thoibaotaichinhvietnam.vn', 'baochinhphu.vn'],
    vnQuery:
      '(site:ssc.gov.vn OR site:hsx.vn OR site:hnx.vn OR site:vsdc.vn OR site:thoibaotaichinhvietnam.vn OR site:baochinhphu.vn) ("chứng khoán" OR "nâng hạng" OR "KRX" OR "VN-Index" OR "trái phiếu doanh nghiệp") when:180d',
    intlQuery: '(site:imf.org OR site:ftserussell.com OR site:msci.com) (Vietnam market OR emerging market) when:180d',
  },
  {
    id: 'dau-khi',
    name: 'Dầu khí',
    tickers: ['GAS', 'PVS', 'PVD', 'BSR', 'PLX'],
    officialLabels: ['pvn.vn', 'nangluongvietnam.vn', 'congthuong.vn', 'opec.org', 'eia.gov'],
    vnQuery:
      '(site:pvn.vn OR site:nangluongvietnam.vn OR site:congthuong.vn OR site:baochinhphu.vn) ("dầu khí" OR "Petrovietnam" OR "Lô B" OR "xăng dầu" OR "LNG") when:180d',
    intlQuery: '(site:opec.org OR site:eia.gov) (oil OR crude OR petroleum OR LNG) when:180d',
  },
  {
    id: 'duong',
    name: 'Đường',
    tickers: ['SBT', 'QNS', 'SLS', 'LSS'],
    officialLabels: ['vssa.com.vn', 'nongnghiep.vn', 'congthuong.vn', 'isosugar.org'],
    vnQuery:
      '(site:vssa.com.vn OR site:moit.gov.vn OR site:mard.gov.vn OR site:nongnghiep.vn OR site:congthuong.vn) ("mía đường" OR "giá đường" OR "nhập khẩu đường") when:180d',
    intlQuery: '(site:isosugar.org OR site:fao.org) sugar when:180d',
  },
];

export const fallbackArticles: FTArticle[] = [
  {
    id: 'lead-lai-suat-ty-gia',
    slug: 'lai-suat-lien-ngan-hang-va-bien-do-dieu-hanh-ty-gia',
    kicker: 'Chính sách Tiền tệ',
    title: 'Lãi suất liên ngân hàng nhích tăng: Đâu là ngưỡng chịu đựng mới của tỷ giá?',
    summary:
      'Ngân hàng Nhà nước sử dụng linh hoạt kênh OMO để giữ cân bằng thanh khoản mùa cao điểm cuối năm, trong khi mặt bằng lãi suất huy động kỳ hạn dài chưa đảo chiều.',
    category: 'Vĩ mô',
    author: '',
    date: '30/11/2026',
    readTime: '4 phút đọc',
    isLead: true,
    mostReadRank: 1,
    imagePlaceholder: {
      src: '/src/assets/images/ft_banking_architecture_1796026341649.jpg',
      alt: 'Kiến trúc ngân hàng trung ương và khối nhà kính hiện đại',
      caption: 'Áp lực thanh khoản cuối quý chủ yếu tập trung trên thị trường liên ngân hàng.',
      label: 'Tiền tệ & Thanh khoản',
    },
    relatedIds: ['big-read-chu-ky-tin-dung', 'top-trai-phieu-chinh-phu', 'pick-khoi-ngoai-ban-rong'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Thanh khoản mùa vụ và vai trò của kênh OMO',
      },
      {
        type: 'paragraph',
        text: 'Lãi suất qua đêm trên thị trường liên ngân hàng duy trì quanh vùng 4,3%–4,6% khi nhu cầu giải ngân tín dụng tăng tốc về cuối quý IV. Ngân hàng Nhà nước liên tục bơm ròng ngắn hạn để tránh cú sốc thanh khoản.',
      },
      {
        type: 'paragraph',
        text: 'Khác với chu kỳ thắt chặt trước đây, lãi suất huy động 12 tháng tại nhóm ngân hàng thương mại nhà nước gần như đi ngang. Chi phí vốn trung hạn của doanh nghiệp sản xuất vì vậy chưa chịu sức ép mới.',
      },
      {
        type: 'chart',
        symbol: 'TVC:DXY · VND-INTERBANK',
        title: 'So sánh diễn biến chỉ số DXY và lãi suất qua đêm liên ngân hàng',
        caption:
          'Khung biểu đồ TradingView theo dõi chênh lệch lãi suất VND–USD và phản ứng của tỷ giá tự do.',
      },
      {
        type: 'heading',
        text: '2. Tác động thực tế tới định giá cổ phiếu',
      },
      {
        type: 'paragraph',
        text: 'Khi chênh lệch lãi suất VND–USD được thu hẹp về vùng dương nhẹ, động lực rút vốn ngắn hạn từ khối ngoại thường dịu bớt. Dòng tiền nội quay lại phân hóa theo triển vọng lợi nhuận quý IV.',
      },
      {
        type: 'paragraph',
        text: 'Thay vì phản ứng theo từng phiên biến động của tỷ giá, nhà đầu tư nên theo dõi đồng thời lợi suất trái phiếu Chính phủ kỳ hạn 10 năm và tốc độ hấp thụ tín dụng thực của nền kinh tế.',
      },
    ],
  },
  {
    id: 'big-read-chu-ky-tin-dung',
    slug: 'the-big-read-dong-von-dau-tu-cong-va-chu-ky-tai-cau-truc-2026',
    kicker: 'The Big Read · Kinh tế Việt Nam',
    title: 'Dòng vốn hạ tầng và bài toán chuyển dịch tăng trưởng của nền kinh tế',
    summary:
      'Khi giải ngân đầu tư công bước vào giai đoạn nghiệm thu cao điểm, câu hỏi lớn hơn nằm ở khả năng lan tỏa sang khu vực tư nhân, năng suất cảng biển và biên lợi nhuận doanh nghiệp niêm yết.',
    category: 'Vĩ mô',
    author: '',
    date: '30/11/2026',
    readTime: '7 phút đọc',
    isBigRead: true,
    mostReadRank: 2,
    imagePlaceholder: {
      src: '/src/assets/images/ft_big_read_macro_1796026340092.jpg',
      alt: 'Đường chân trời khu tài chính TP.HCM bên sông Sài Gòn lúc bình minh',
      caption: 'Khu trung tâm tài chính TP.HCM — nơi hội tụ dòng vốn tín dụng và đầu tư tư nhân.',
      label: 'The Big Read',
    },
    relatedIds: ['lead-lai-suat-ty-gia', 'top-cang-bien-xuat-khau', 'chart-vnindex-tich-luy'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Từ giải ngân ngân sách đến đơn hàng thực tế',
      },
      {
        type: 'paragraph',
        text: 'Trong hơn một thập kỷ, đầu tư công thường bị nhìn nhận như công cụ kích cầu ngắn hạn. Tuy nhiên, quy mô các tuyến cao tốc trục dọc và hạ tầng cảng nước sâu lần này đang trực tiếp kéo giảm chi phí logistics.',
      },
      {
        type: 'paragraph',
        text: 'Dữ liệu nghiệm thu quý gần nhất cho thấy dòng tiền đã bắt đầu chảy đều về nhóm nhà thầu hạ tầng đầu ngành và doanh nghiệp vật liệu xây dựng có mỏ khai thác gần dự án.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VNINDEX · MACRO-CAPEX',
        title: 'Tiến độ giải ngân đầu tư công và tương quan nhóm hạ tầng',
        caption:
          'Khung biểu đồ TradingView đối chiếu nhịp tăng trưởng chỉ số ngành xây dựng – vật liệu với VN-Index.',
      },
      {
        type: 'heading',
        text: '2. Phép thử dành cho khu vực doanh nghiệp tư nhân',
      },
      {
        type: 'paragraph',
        text: 'Đầu tư công chỉ phát huy hiệu quả dài hạn khi kích hoạt được chu kỳ đầu tư mới từ khu vực tư nhân. Tín hiệu tích cực là chỉ số sản xuất công nghiệp PMI và lượng đơn hàng xuất khẩu mới đã duy trì trên ngưỡng mở rộng.',
      },
      {
        type: 'paragraph',
        text: 'Ở góc độ thị trường vốn, sự phân hóa sẽ diễn ra mạnh mẽ giữa doanh nghiệp sở hữu bảng cân đối kế toán lành mạnh và nhóm phụ thuộc hoàn toàn vào đòn bẩy nợ vay ngắn hạn.',
      },
    ],
  },
  {
    id: 'top-nganh-ngan-hang-nim',
    slug: 'nganh-ngan-hang-phan-hoa-bien-lai-rong-va-bo-dem-casa',
    kicker: 'Ngành Ngân hàng',
    title: 'Ngành Ngân hàng: Cuộc đua CASA định hình lại khoảng cách biên lãi ròng',
    summary:
      'Áp lực giữ lãi suất cho vay thấp để đạt hạn mức tín dụng khiến NIM toàn ngành phục hồi chậm, nhưng lợi thế nghiêng rõ về nhóm có chi phí vốn rẻ và nợ nhóm 2 hạ nhiệt.',
    category: 'Ngành',
    author: '',
    date: '29/11/2026',
    readTime: '5 phút đọc',
    mostReadRank: 4,
    isChartSpotlight: true,
    chartSymbol: 'HOSE:VNFIN',
    price: '1.631,40',
    changePercent: -0.48,
    timeframe: '30 phiên',
    updatedLabel: '29/11/2026',
    series: [
      1648.2, 1654.6, 1661.0, 1658.4, 1665.8,
      1669.5, 1663.2, 1655.0, 1649.8, 1653.4,
      1646.1, 1641.5, 1637.8, 1639.2, 1631.4,
    ],
    chartUrl: buildTrackedUrl('https://www.tradingview.com/chart/?symbol=HOSE%3AVNFIN', {
      medium: 'chart_strip',
      campaign: 'market_pulse',
      content: 'chart_vnfin',
    }),
    imagePlaceholder: {
      src: '/src/assets/images/ft_banking_architecture_1796026341649.jpg',
      alt: 'Trụ sở định chế ngân hàng hiện đại',
      caption: 'Tỷ lệ CASA trên 25% trở thành lớp đệm bảo vệ NIM trong môi trường lãi suất cạnh tranh.',
      label: 'Tài chính - Ngân hàng',
    },
    relatedIds: ['lead-lai-suat-ty-gia', 'stock-mbb-tang-truong-tin-dung', 'chart-vnindex-tich-luy'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Cạnh tranh lãi suất đầu ra bào mòn biên lợi nhuận nhóm nhỏ',
      },
      {
        type: 'paragraph',
        text: 'Để đẩy tăng trưởng tín dụng đạt mục tiêu cả năm, các ngân hàng thương mại tiếp tục duy trì nhiều gói vay ưu đãi cho doanh nghiệp sản xuất và bán lẻ. Biên lãi ròng (NIM) vì thế phân hóa sâu giữa các nhóm.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VNFIN',
        title: 'Xu hướng chỉ số tài chính VNFIN và vùng định giá P/B 5 năm',
        caption: 'Khung biểu đồ TradingView theo dõi sức mạnh tương đối của nhóm Ngân hàng.',
      },
      {
        type: 'heading',
        text: '2. Chất lượng tài sản và chi phí dự phòng là điểm tựa',
      },
      {
        type: 'paragraph',
        text: 'Nhóm ngân hàng có tỷ lệ bao phủ nợ xấu cao và tốc độ hình thành nợ nhóm 2 chững lại sẽ có dư địa tăng trưởng lợi nhuận trước thuế vượt trội hơn trong hai quý đầu năm sau.',
      },
    ],
  },
  {
    id: 'top-cang-bien-xuat-khau',
    slug: 'cang-bien-va-logistics-san-luong-container-vuot-ky-vong',
    kicker: 'Ngành Logistics',
    title: 'Cảng biển & Vận tải: Sản lượng container nước sâu tăng tốc nhờ đơn hàng xuất khẩu',
    summary:
      'Lưu lượng hàng hóa qua cụm cảng Cái Mép – Thị Vải và Hải Phòng giữ nhịp tăng hai chữ số khi các tuyến tàu mẹ mở rộng công suất trước mùa tiêu dùng cuối năm.',
    category: 'Ngành',
    author: '',
    date: '28/11/2026',
    readTime: '5 phút đọc',
    mostReadRank: 5,
    isChartSpotlight: true,
    chartSymbol: 'HOSE:GMD',
    price: '68.400',
    changePercent: 2.15,
    timeframe: '30 phiên',
    updatedLabel: '28/11/2026',
    series: [
      63200, 63600, 63400, 64100, 64800,
      64500, 65200, 65900, 65700, 66400,
      66900, 66800, 67300, 67000, 68400,
    ],
    chartUrl: buildTrackedUrl('https://www.tradingview.com/chart/?symbol=HOSE%3AGMD', {
      medium: 'chart_strip',
      campaign: 'market_pulse',
      content: 'chart_gmd',
    }),
    imagePlaceholder: {
      src: '/src/assets/images/ft_industrial_port_1796026343129.jpg',
      alt: 'Cảng container nước sâu và cần trục thép lúc hoàng hôn',
      caption: 'Hiệu suất khai thác tại các cụm cảng nước sâu duy trì ở mức cao.',
      label: 'Cảng biển & Logistics',
    },
    relatedIds: ['big-read-chu-ky-tin-dung', 'stock-hpg-cong-suat-moi', 'top-nang-luong-dien'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Cảng nước sâu hưởng lợi kép từ sản lượng và biểu phí',
      },
      {
        type: 'paragraph',
        text: 'Xu hướng dịch chuyển chuỗi cung ứng sản xuất sang Đông Nam Á giúp sản lượng container thông qua các cảng nước sâu liên tục lập mốc cao mới. Điều chỉnh khung giá bốc dỡ tạo thêm dư địa cho biên lợi nhuận gộp.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:GMD · CONTAINER-INDEX',
        title: 'Diễn biến giá cổ phiếu cảng biển đầu ngành và chỉ số cước vận tải',
        caption: 'Khung biểu đồ TradingView theo dõi xu hướng trung hạn nhóm doanh nghiệp cảng biển.',
      },
      {
        type: 'heading',
        text: '2. Biến số cần theo dõi trong năm tới',
      },
      {
        type: 'paragraph',
        text: 'Rủi ro chính sách thuế quan toàn cầu và biến động giá cước tàu biển giao ngay sẽ quyết định liệu đà tăng trưởng lợi nhuận của nhóm vận tải có duy trì ổn định sang nửa đầu năm sau hay không.',
      },
    ],
  },
  {
    id: 'top-nang-luong-dien',
    slug: 'nganh-dien-va-ha-tang-truyen-tai-co-hoi-tu-quy-hoach-moi',
    kicker: 'Ngành Năng lượng',
    title: 'Hạ tầng truyền tải và năng lượng tái tạo: Dòng tiền mới từ cơ chế mua bán điện trực tiếp',
    summary:
      'Cơ chế DPPA và tiến độ hoàn thiện các đường dây truyền tải 500kV mở ra chu kỳ đầu tư thiết bị điện và giải tỏa công suất cho nhóm doanh nghiệp phát điện.',
    category: 'Ngành',
    author: '',
    date: '26/11/2026',
    readTime: '4 phút đọc',
    imagePlaceholder: {
      src: '/src/assets/images/ft_energy_infrastructure_1796026343001.jpg',
      alt: 'Đường dây truyền tải điện cao thế và tua-bin điện gió ven biển lúc hoàng hôn',
      caption: 'Hạ tầng truyền tải điện đóng vai trò nút thắt cốt lõi của chu kỳ tăng trưởng công nghiệp.',
      label: 'Năng lượng & Hạ tầng',
    },
    relatedIds: ['big-read-chu-ky-tin-dung', 'top-cang-bien-xuat-khau', 'stock-hpg-cong-suat-moi'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Tăng trưởng phụ tải điện vượt 10% đặt ra yêu cầu cấp thiết về mở rộng lưới truyền tải và đa dạng hóa nguồn điện nền. Nhóm doanh nghiệp xây lắp điện và thiết bị lưới ghi nhận khối lượng công việc tăng rõ rệt.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:PC1 · POWER-SECTOR',
        title: 'Biểu đồ kỹ thuật nhóm cổ phiếu hạ tầng điện và năng lượng',
        caption: 'Khung biểu đồ TradingView theo dõi nhịp tích lũy của nhóm xây lắp và phát điện.',
      },
      {
        type: 'paragraph',
        text: 'Với nhà đầu tư ưu tiên phòng thủ, các doanh nghiệp thủy điện và nhiệt điện có dòng tiền tự do đều, tỷ lệ trả cổ tức tiền mặt cao tiếp tục là điểm tựa hợp lý cho danh mục.',
      },
    ],
  },
  {
    id: 'stock-hpg-cong-suat-moi',
    slug: 'co-phieu-hpg-diem-roi-cong-suat-va-bien-loi-nhuan-hrc',
    kicker: 'Cổ phiếu · Thép',
    title: 'HPG: Điểm rơi công suất HRC mới và lợi thế chi phí nguyên liệu đầu vào',
    summary:
      'Khi tổ hợp mới từng bước đi vào vận hành thương mại, cơ cấu doanh thu chuyển dịch mạnh sang thép cuộn cán nóng giúp giảm tính mùa vụ và mở rộng quy mô dài hạn.',
    category: 'Cổ phiếu',
    author: '',
    date: '25/11/2026',
    readTime: '5 phút đọc',
    isChartSpotlight: true,
    chartSymbol: 'HOSE:HPG',
    price: '27.350',
    changePercent: -0.73,
    timeframe: '30 phiên',
    updatedLabel: '25/11/2026',
    series: [
      27900, 28350, 28500, 28100, 27750,
      27950, 28150, 27800, 27600, 27700,
      27450, 27650, 27500, 27550, 27350,
    ],
    chartUrl: buildTrackedUrl('https://www.tradingview.com/chart/?symbol=HOSE%3AHPG', {
      medium: 'chart_strip',
      campaign: 'market_pulse',
      content: 'chart_hpg',
    }),
    imagePlaceholder: {
      src: '/src/assets/images/ft_industrial_port_1796026343129.jpg',
      alt: 'Khu vực bến cảng công nghiệp vận chuyển nguyên liệu và thép',
      caption: 'Lợi thế cảng nước sâu và quy mô lò cao giúp tối ưu giá thành sản xuất thép.',
      label: 'Phân tích Doanh nghiệp',
    },
    relatedIds: ['pick-bay-dinh-gia-pe', 'top-cang-bien-xuat-khau', 'stock-mbb-tang-truong-tin-dung'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Chuyển dịch tỷ trọng sang thép cuộn cán nóng (HRC)',
      },
      {
        type: 'paragraph',
        text: 'Thị trường nội địa vẫn đang nhập siêu lớn đối với dòng thép HRC phục vụ sản xuất tôn mạ và cơ khí chế tạo. Công suất tăng thêm giúp doanh nghiệp đầu ngành chủ động chiếm lĩnh phần thị phần còn bỏ ngỏ.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:HPG',
        title: 'Cấu trúc giá và vùng tích lũy khối lượng cổ phiếu HPG khung tuần',
        caption: 'Khung biểu đồ TradingView theo dõi vùng hỗ trợ dài hạn và thanh khoản cổ phiếu HPG.',
      },
      {
        type: 'heading',
        text: '2. Ba dữ liệu cần kiểm tra hàng tháng',
      },
      {
        type: 'paragraph',
        text: 'Nhà đầu tư cần cập nhật đều đặn sản lượng tiêu thụ hàng tháng, chênh lệch giá HRC nội địa so với Trung Quốc và tỷ lệ nợ vay ròng trên vốn chủ sở hữu trong giai đoạn cao điểm giải ngân đầu tư.',
      },
    ],
  },
  {
    id: 'stock-mbb-tang-truong-tin-dung',
    slug: 'co-phieu-mbb-loi-the-casa-va-toc-do-mo-rong-tin-dung',
    kicker: 'Cổ phiếu · Ngân hàng',
    title: 'MBB: Duy trì top đầu CASA và dư địa mở rộng tín dụng vượt trung bình ngành',
    summary:
      'Hệ sinh thái ngân hàng số tiếp tục mang lại nguồn tiền gửi không kỳ hạn giá rẻ, giúp MBB giữ biên lãi ròng ổn định trong khi vẫn có dư địa tăng trưởng tín dụng cao.',
    category: 'Cổ phiếu',
    author: '',
    date: '23/11/2026',
    readTime: '4 phút đọc',
    imagePlaceholder: {
      src: '/src/assets/images/ft_banking_architecture_1796026341649.jpg',
      alt: 'Mặt tiền ngân hàng thương mại',
      caption: 'Lợi thế chi phí vốn giúp duy trì ROE cao hơn mặt bằng chung toàn ngành.',
      label: 'Phân tích Cổ phiếu',
    },
    relatedIds: ['top-nganh-ngan-hang-nim', 'stock-hpg-cong-suat-moi', 'lead-lai-suat-ty-gia'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Tỷ lệ CASA dẫn đầu hệ thống giúp chi phí huy động bình quân của MBB duy trì ở mức cạnh tranh ngay cả khi mặt bằng lãi suất huy động có dấu hiệu nhích nhẹ tại nhóm ngân hàng tư nhân.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:MBB',
        title: 'Diễn biến giá cổ phiếu MBB và vùng định giá P/B lịch sử',
        caption: 'Khung biểu đồ TradingView phân tích xu hướng giá cổ phiếu MBB theo khung ngày và tuần.',
      },
      {
        type: 'paragraph',
        text: 'Điểm cần theo dõi sát trong hai quý tới là tiến độ xử lý các khoản vay tái cơ cấu và tốc độ phục hồi tỷ lệ bao phủ nợ xấu về lại trên ngưỡng 100%.',
      },
    ],
  },
  {
    id: 'chart-vnindex-tich-luy',
    slug: 'bieu-do-vnindex-cau-truc-tich-luy-va-vung-thanh-khoan-quan-trong',
    kicker: 'Biểu đồ · Chiến lược',
    title: 'VN-Index trong vùng tích lũy trung hạn: Đọc vị cấu trúc thanh khoản và độ rộng thị trường',
    summary:
      'Chỉ số chung đi ngang trong biên độ hẹp nhưng số lượng cổ phiếu giữ trên đường trung bình 50 tuần đang cải thiện dần — tín hiệu đặc trưng của pha tích lũy có chọn lọc.',
    category: 'Phương pháp',
    author: '',
    date: '24/11/2026',
    readTime: '4 phút đọc',
    isChartSpotlight: true,
    chartSymbol: 'HOSE:VNINDEX',
    price: '1.268,45',
    changePercent: 0.64,
    timeframe: '30 phiên',
    updatedLabel: '24/11/2026',
    series: [
      1258.4, 1255.2, 1251.8, 1249.5, 1253.1,
      1256.8, 1254.4, 1257.9, 1261.2, 1259.6,
      1262.8, 1264.5, 1263.1, 1260.4, 1268.45,
    ],
    chartUrl: buildTrackedUrl('https://www.tradingview.com/chart/?symbol=HOSE%3AVNINDEX', {
      medium: 'chart_strip',
      campaign: 'market_pulse',
      content: 'chart_vnindex',
    }),
    imagePlaceholder: {
      src: '/src/assets/images/ft_big_read_macro_1796026340092.jpg',
      alt: 'Toàn cảnh trung tâm tài chính TP.HCM',
      caption: 'Độ rộng thị trường và thanh khoản tích lũy là hai thước đo đáng tin cậy hơn điểm số đơn lẻ.',
      label: 'Biểu đồ & Thị trường',
    },
    relatedIds: ['big-read-chu-ky-tin-dung', 'method-quy-mo-vi-the', 'top-nganh-ngan-hang-nim'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Khi thị trường giao dịch với thanh khoản thấp trong biên độ hẹp, cảm giác nhàm chán thường khiến nhà đầu tư giao dịch quá mức ở các mã đầu cơ. Tuy nhiên, đây lại là lúc dòng tiền lớn âm thầm gom nhóm cơ bản.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VNINDEX',
        title: 'Biểu đồ VN-Index khung tuần: Vùng hỗ trợ cấu trúc và khối lượng',
        caption: 'Khung biểu đồ TradingView quan sát biên độ dao động và phân bổ thanh khoản trung hạn.',
      },
      {
        type: 'paragraph',
        text: 'Thay vì cố gắng đoán chính xác ngày bứt phá của chỉ số chung, chiến lược hợp lý là theo dõi những cổ phiếu đầu tiên vượt nền tích lũy với kết quả kinh doanh tăng trưởng thực chất.',
      },
    ],
  },
  {
    id: 'method-quy-mo-vi-the',
    slug: 'khung-phan-bo-ty-trong-va-gioi-han-rui-ro-danh-muc-ca-nhan',
    kicker: 'Phương pháp · Quản trị Rủi ro',
    title: 'Khung phân bổ tỷ trọng 3 lớp: Cách kiểm soát mức sụt giảm tối đa của danh mục',
    summary:
      'Hiệu suất dài hạn được quyết định nhiều hơn bởi cách bạn giới hạn tổn thất khi nhận định sai, thay vì cố gắng đạt tỷ lệ đúng tuyệt đối trên từng thương vụ.',
    category: 'Phương pháp',
    author: '',
    date: '21/11/2026',
    readTime: '5 phút đọc',
    imagePlaceholder: {
      alt: 'Cấu trúc quản trị danh mục đầu tư',
      caption: 'Khống chế rủi ro mỗi vị thế ở mức 1,5%–2% NAV giúp giữ tâm lý ổn định qua mọi chu kỳ.',
      label: 'Phương pháp Đầu tư',
    },
    relatedIds: ['method-doc-bao-cao-luu-chuyen', 'pick-ky-luat-cat-lo', 'chart-vnindex-tich-luy'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Tính quy mô vị thế ngược từ điểm vô hiệu hóa luận điểm',
      },
      {
        type: 'paragraph',
        text: 'Trước khi giải ngân, hãy xác định rõ mức giá hoặc điều kiện kinh doanh cho thấy nhận định ban đầu đã sai. Từ khoảng cách rủi ro đó, tính ngược ra tỷ trọng cổ phiếu sao cho khoản lỗ tối đa không vượt quá 2% tổng tài sản.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VNINDEX · POSITION-SIZING',
        title: 'Mô phỏng mức sụt giảm danh mục (Drawdown) theo kỷ luật tỷ trọng',
        caption: 'Khung biểu đồ TradingView minh họa tác động của phân bổ tiền mặt theo biến động thị trường.',
      },
      {
        type: 'heading',
        text: '2. Tập trung vừa đủ trong 4 đến 6 cổ phiếu cốt lõi',
      },
      {
        type: 'paragraph',
        text: 'Danh mục quá dàn trải khiến bạn không đủ thời gian đọc kỹ báo cáo quý, trong khi dồn toàn bộ vào một mã duy nhất dễ gặp rủi ro sự kiện bất ngờ. Cấu trúc 4–6 mã thuộc 3–4 nhóm ngành khác nhau tạo sự cân bằng bền vững.',
      },
    ],
  },
  {
    id: 'method-doc-bao-cao-luu-chuyen',
    slug: 'ba-chi-so-tren-bao-cao-luu-chuyen-tien-te-can-kiem-tra-dau-tien',
    kicker: 'Phương pháp · Báo cáo Tài chính',
    title: 'Ba dòng dữ liệu trên báo cáo lưu chuyển tiền tệ giúp lọc sớm rủi ro lợi nhuận ảo',
    summary:
      'Lợi nhuận sau thuế có thể đẹp trên giấy, nhưng dòng tiền thuần từ hoạt động kinh doanh và biến động khoản phải thu mới phản ánh sức khỏe thật của doanh nghiệp.',
    category: 'Phương pháp',
    author: '',
    date: '19/11/2026',
    readTime: '4 phút đọc',
    imagePlaceholder: {
      alt: 'Phân tích báo cáo lưu chuyển tiền tệ',
      caption: 'So sánh CFO và lợi nhuận ròng trong 4 quý liên tiếp giúp loại bỏ sớm các trường hợp ghi nhận sớm doanh thu.',
      label: 'Phân tích Tài chính',
    },
    relatedIds: ['method-quy-mo-vi-the', 'stock-hpg-cong-suat-moi', 'pick-bay-dinh-gia-pe'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Khi phân tích một doanh nghiệp sản xuất hoặc thương mại, bước đầu tiên không phải là đọc dòng lợi nhuận sau thuế mà là đối chiếu nó với lưu chuyển tiền thuần từ hoạt động kinh doanh (CFO) trong ít nhất 4 quý gần nhất.',
      },
      {
        type: 'chart',
        symbol: 'FINANCIAL-QUALITY · CFO-RATIO',
        title: 'Tương quan chất lượng dòng tiền (CFO/Lợi nhuận ròng) và hiệu suất cổ phiếu',
        caption: 'Khung biểu đồ TradingView minh họa lợi thế dài hạn của nhóm doanh nghiệp tạo dòng tiền thật.',
      },
      {
        type: 'paragraph',
        text: 'Nếu lợi nhuận tăng liên tục nhưng khoản phải thu khách hàng phình to nhanh hơn tốc độ tăng doanh thu, nhà đầu tư cần thận trọng kiểm tra thuyết minh nợ xấu và chính sách bán chịu của doanh nghiệp.',
      },
    ],
  },
  {
    id: 'top-trai-phieu-chinh-phu',
    slug: 'loi-suat-trai-phieu-chinh-phu-10-nam-chi-bao-tham-lang-cua-thi-truong',
    kicker: 'Vĩ mô · Trái phiếu',
    title: 'Lợi suất trái phiếu Chính phủ 10 năm: Thước đo thầm lặng của chi phí vốn cổ phiếu',
    summary:
      'Biến động chậm rãi của đường cong lợi suất trái phiếu Chính phủ thường báo hiệu sớm hơn sự dịch chuyển khẩu vị rủi ro của dòng tiền tổ chức.',
    category: 'Vĩ mô',
    author: '',
    date: '22/11/2026',
    readTime: '4 phút đọc',
    imagePlaceholder: {
      alt: 'Đường cong lợi suất trái phiếu Chính phủ',
      caption: 'Mặt bằng lợi suất trái phiếu 10 năm là neo định giá quan trọng cho thị trường chứng khoán.',
      label: 'Trái phiếu & Vĩ mô',
    },
    relatedIds: ['lead-lai-suat-ty-gia', 'big-read-chu-ky-tin-dung', 'chart-vnindex-tich-luy'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Trong các mô hình định giá dòng tiền chiết khấu, lợi suất trái phiếu Chính phủ kỳ hạn 10 năm đóng vai trò lãi suất phi rủi ro cơ sở. Khi mặt bằng này ổn định dưới 3%, áp lực nén hệ số P/E của thị trường cổ phiếu giảm đáng kể.',
      },
      {
        type: 'chart',
        symbol: 'TVC:VN10Y · TVC:US10Y',
        title: 'Lợi suất trái phiếu Chính phủ Việt Nam 10Y so với Mỹ 10Y',
        caption: 'Khung biểu đồ TradingView theo dõi chênh lệch lợi suất trái phiếu kỳ hạn dài.',
      },
      {
        type: 'paragraph',
        text: 'Theo dõi kết quả đấu thầu trái phiếu Kho bạc hàng tuần giúp nhà đầu tư nắm được khẩu vị thực tế của các ngân hàng thương mại và công ty bảo hiểm — hai khối nắm giữ lượng vốn dài hạn lớn nhất.',
      },
    ],
  },
  {
    id: 'method-dinh-gia-ev-ebitda',
    slug: 'phuong-phap-dinh-gia-ev-ebitda-cho-doanh-nghiep-san-xuat',
    kicker: 'Phương pháp · Định giá',
    title: 'Định giá EV/EBITDA: Cách loại bỏ nhiễu khấu hao và đòn bẩy nợ ở doanh nghiệp sản xuất',
    summary:
      'Khi doanh nghiệp vừa hoàn tất nhà máy mới, chi phí khấu hao và lãi vay khiến P/E tạm thời bị đẩy cao — EV/EBITDA giúp nhìn rõ năng lực tạo dòng tiền lõi.',
    category: 'Phương pháp',
    author: '',
    date: '20/11/2026',
    readTime: '5 phút đọc',
    imagePlaceholder: {
      alt: 'Phân tích khung định giá EV/EBITDA cho doanh nghiệp sản xuất',
      caption: 'So sánh EV/EBITDA giữa các chu kỳ đầu tư giúp nhận diện điểm đảo chiều biên lợi nhuận.',
      label: 'Định giá Doanh nghiệp',
    },
    relatedIds: ['method-doc-bao-cao-luu-chuyen', 'method-quy-mo-vi-the', 'stock-mbb-tang-truong-tin-dung'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Vì sao P/E dễ gây nhiễu ở giai đoạn đầu vận hành nhà máy',
      },
      {
        type: 'paragraph',
        text: 'Các doanh nghiệp công nghiệp nặng hoặc hạ tầng thường ghi nhận chi phí khấu hao và lãi vay tăng mạnh ngay khi dự án mới đi vào vận hành, khiến lợi nhuận ròng năm đầu thấp hơn năng lực sinh tiền thực tế.',
      },
      {
        type: 'chart',
        symbol: 'VALUATION · EV-EBITDA',
        title: 'Tương quan bội số EV/EBITDA và chu kỳ mở rộng công suất',
        caption: 'Khung biểu đồ TradingView theo dõi vùng định giá hợp lý trước điểm bùng nổ lợi nhuận.',
      },
      {
        type: 'paragraph',
        text: 'Kết hợp EV/EBITDA cùng tỷ lệ Nợ vay ròng/EBITDA cho phép nhà đầu tư so sánh công bằng giữa doanh nghiệp dùng nhiều đòn bẩy và doanh nghiệp có lượng tiền mặt ròng lớn.',
      },
    ],
  },
];

export const editorsPicks: FTArticle[] = [
  {
    id: 'pick-khoi-ngoai-ban-rong',
    slug: 'goc-nhin-dong-von-ngoai-va-cau-chuyen-nang-hang-thi-truong',
    kicker: 'Góc nhìn',
    title: 'Đừng chỉ nhìn con số bán ròng của khối ngoại mà bỏ qua cấu trúc dòng tiền nội',
    summary:
      'Áp lực rút ròng từ các quỹ ETF thụ động không đồng nghĩa với sự suy yếu nội tại; thanh khoản thực đang dịch chuyển sang nhóm nhà đầu tư tổ chức trong nước.',
    category: 'Góc nhìn',
    author: '',
    date: '29/11/2026',
    readTime: '4 phút đọc',
    isEditorsPick: true,
    mostReadRank: 3,
    imagePlaceholder: {
      src: '/src/assets/images/ft_banking_architecture_1796026341649.jpg',
      alt: 'Tòa nhà định chế tài chính',
      caption: 'Dòng tiền tổ chức trong nước ngày càng đóng vai trò cân bằng thanh khoản.',
      label: 'Góc nhìn Ban biên tập',
    },
    relatedIds: ['lead-lai-suat-ty-gia', 'method-quy-mo-vi-the', 'pick-bay-dinh-gia-pe'],
    contentSections: [
      {
        type: 'heading',
        text: '1. Phân biệt bán ròng cơ cấu và bán ròng bi quan',
      },
      {
        type: 'paragraph',
        text: 'Phần lớn giá trị bán ròng trên sàn HOSE trong nhiều tháng qua đến từ hoạt động tái cơ cấu danh mục toàn cầu khi lợi suất trái phiếu Mỹ đứng ở vùng cao. Đây là dòng tiền mang tính cơ học nhiều hơn là đánh giá lại từng doanh nghiệp.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VN30 · FOREIGN-FLOW',
        title: 'Tương quan diễn biến VN30 và chu kỳ mua/bán ròng khối ngoại',
        caption: 'Khung biểu đồ TradingView theo dõi biến động rổ VN30 qua các đợt cơ cấu quỹ.',
      },
      {
        type: 'heading',
        text: '2. Vai trò hấp thụ của nhà đầu tư nội',
      },
      {
        type: 'paragraph',
        text: 'Dù chịu áp lực cung ngoại lớn, VN-Index vẫn giữ vững nền định giá quanh vùng P/E 13 lần nhờ lực cầu đều từ các quỹ mở và nhà đầu tư cá nhân trung hạn. Đây là nền tảng quan trọng trước thềm đánh giá nâng hạng.',
      },
    ],
  },
  {
    id: 'pick-bay-dinh-gia-pe',
    slug: 'bay-dinh-gia-pe-thap-o-nhom-co-phieu-chu-ky',
    kicker: 'Góc nhìn · Định giá',
    title: 'Cái bẫy P/E thấp ở cổ phiếu chu kỳ: Bài học từ đỉnh lợi nhuận',
    summary:
      'Trong các ngành hàng hóa và vật liệu, bội số P/E rẻ nhất thường xuất hiện ngay vùng đỉnh chu kỳ kinh doanh thay vì vùng đáy an toàn.',
    category: 'Góc nhìn',
    author: '',
    date: '28/11/2026',
    readTime: '3 phút đọc',
    isEditorsPick: true,
    imagePlaceholder: {
      alt: 'Biểu đồ chu kỳ định giá cổ phiếu',
      caption: 'Định giá cổ phiếu chu kỳ cần nhìn theo P/B và biên lợi nhuận chuẩn hóa.',
      label: 'Định giá',
    },
    relatedIds: ['stock-hpg-cong-suat-moi', 'method-quy-mo-vi-the', 'pick-khoi-ngoai-ban-rong'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Nhiều nhà đầu tư cá nhân bị thu hút bởi mức P/E chỉ 5–6 lần ở các doanh nghiệp thép, hóa chất hay vận tải biển sau một năm bùng nổ giá bán. Thực tế, mẫu số lợi nhuận khi đó đang ở mức cao bất thường khó duy trì.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:HPG · CYCLICAL-PB',
        title: 'Định giá P/B lịch sử so với chu kỳ biên lợi nhuận gộp',
        caption: 'Khung biểu đồ TradingView minh họa độ lệch giữa P/E và P/B của nhóm chu kỳ.',
      },
      {
        type: 'paragraph',
        text: 'Ngược lại, thời điểm P/E trông có vẻ đắt đỏ vì lợi nhuận tạm thời suy giảm nhưng P/B lùi về dưới 1,2 lần cùng hàng tồn kho giá cao đã giải phóng xong mới là vùng đáng nghiên cứu kỹ.',
      },
    ],
  },
  {
    id: 'pick-ky-luat-cat-lo',
    slug: 'tai-sao-nha-dau-tu-thuong-ban-som-co-phieu-tot',
    kicker: 'Góc nhìn · Tâm lý',
    title: 'Vì sao nhà đầu tư thường chốt lời sớm cổ phiếu dẫn dắt nhưng giữ chặt khoản lỗ?',
    summary:
      'Hiệu ứng ngược vị thế xuất phát từ nhu cầu tìm cảm giác đúng ngắn hạn thay vì tối ưu hóa giá trị kỳ vọng của cả danh mục trong 12 tháng.',
    category: 'Góc nhìn',
    author: '',
    date: '27/11/2026',
    readTime: '4 phút đọc',
    isEditorsPick: true,
    imagePlaceholder: {
      alt: 'Khung kỷ luật đầu tư cá nhân',
      caption: 'Viết sẵn kịch bản hành động giúp loại bỏ cảm tính trong giờ giao dịch.',
      label: 'Tâm lý Thị trường',
    },
    relatedIds: ['method-quy-mo-vi-the', 'method-doc-bao-cao-luu-chuyen', 'pick-bay-dinh-gia-pe'],
    contentSections: [
      {
        type: 'paragraph',
        text: 'Khi một cổ phiếu tăng 10%, nỗi sợ mất đi khoản lãi vừa có khiến nhiều người vội vàng đóng vị thế dù luận điểm doanh nghiệp mới bắt đầu đi vào giai đoạn tăng trưởng lợi nhuận.',
      },
      {
        type: 'chart',
        symbol: 'HOSE:VNINDEX · RISK-REWARD',
        title: 'Phân phối tỷ suất sinh lời và ảnh hưởng của tỷ lệ Lãi/Lỗ trung bình',
        caption: 'Khung biểu đồ TradingView đối chiếu hiệu suất giữ cổ phiếu dẫn dắt theo xu hướng tuần.',
      },
      {
        type: 'paragraph',
        text: 'Cách khắc phục hiệu quả nhất là tách rời thời điểm phân tích với giờ khớp lệnh: chỉ đánh giá lại danh mục vào cuối tuần dựa trên 3 gạch đầu dòng về nền tảng kinh doanh và cấu trúc giá.',
      },
    ],
  },
];

const HNX_TICKERS = new Set(['PVS', 'VGS', 'LAS', 'TNG', 'MBS', 'NTP', 'SLS']);
const UPCOM_TICKERS = new Set(['ACV', 'BSR', 'VGT', 'QNS', 'MML', 'DDV', 'VEA']);

function formatVietnamSymbol(ticker: string): string {
  const code = ticker.trim().toUpperCase();
  if (HNX_TICKERS.has(code)) return `HNX:${code}`;
  if (UPCOM_TICKERS.has(code)) return `UPCOM:${code}`;
  return `HOSE:${code}`;
}

export const chartPresets: ChartPresetsConfig = {
  macro: {
    label: 'Vĩ mô',
    subtitle: 'Chỉ số Vĩ mô cập nhật hằng ngày',
    items: [
      {
        symbol: 'FX_IDC:USDVND',
        label: 'Tỷ giá USD/VND',
        subtitle: 'Ngoại hối · Liên ngân hàng',
      },
      {
        symbol: 'CAPITALCOM:DXY',
        label: 'Chỉ số USD DXY',
        subtitle: 'Sức mạnh đồng Đô la Mỹ',
      },
      {
        symbol: 'FRED:DGS10',
        label: 'Lợi suất TPCP Mỹ 10Y',
        subtitle: 'Chi phí vốn chuẩn toàn cầu',
        dateRange: '12M',
      },
      {
        symbol: 'TVC:UKOIL',
        label: 'Dầu Brent',
        subtitle: 'Năng lượng · Hàng hóa quốc tế',
      },
    ],
  },
  sectors: [
    {
      id: 'ngan-hang',
      name: 'Ngân hàng',
      industryIds: ['ngan-hang'],
      items: [
        { symbol: 'HOSE:VCB', label: 'Vietcombank', subtitle: 'Ngân hàng TMCP Ngoại thương' },
        { symbol: 'HOSE:TCB', label: 'Techcombank', subtitle: 'Ngân hàng TMCP Kỹ thương' },
        { symbol: 'HOSE:MBB', label: 'MB Bank', subtitle: 'Ngân hàng TMCP Quân đội' },
        { symbol: 'HOSE:CTG', label: 'VietinBank', subtitle: 'Ngân hàng TMCP Công thương' },
      ],
    },
    {
      id: 'thep-vlxd',
      name: 'Thép/VLXD',
      industryIds: ['thep', 'xay-dung'],
      items: [
        { symbol: 'HOSE:HPG', label: 'Hòa Phát', subtitle: 'Thép xây dựng & HRC' },
        { symbol: 'HOSE:HSG', label: 'Hoa Sen', subtitle: 'Tôn mạ & Ống thép' },
        { symbol: 'HOSE:NKG', label: 'Thép Nam Kim', subtitle: 'Tôn mạ xuất khẩu' },
        { symbol: 'HOSE:HT1', label: 'Xi măng Hà Tiên 1', subtitle: 'Vật liệu xây dựng' },
      ],
    },
    {
      id: 'bat-dong-san',
      name: 'Bất động sản',
      industryIds: ['bat-dong-san'],
      items: [
        { symbol: 'HOSE:VHM', label: 'Vinhomes', subtitle: 'Đại đô thị & Nhà ở' },
        { symbol: 'HOSE:NLG', label: 'Nam Long', subtitle: 'Nhà ở vừa túi tiền' },
        { symbol: 'HOSE:KDH', label: 'Khang Điền', subtitle: 'Bất động sản TP.HCM' },
        { symbol: 'HOSE:PDR', label: 'Phát Đạt', subtitle: 'Phát triển dự án nhà ở' },
      ],
    },
    {
      id: 'chung-khoan',
      name: 'Chứng khoán',
      industryIds: ['chung-khoan'],
      items: [
        { symbol: 'HOSE:SSI', label: 'Chứng khoán SSI', subtitle: 'Môi giới & Cho vay margin' },
        { symbol: 'HOSE:VCI', label: 'Vietcap', subtitle: 'Ngân hàng đầu tư & Khối ngoại' },
        { symbol: 'HOSE:HCM', label: 'Chứng khoán HSC', subtitle: 'Môi giới tổ chức' },
        { symbol: 'HOSE:VND', label: 'VNDirect', subtitle: 'Bán lẻ & Trái phiếu' },
      ],
    },
    {
      id: 'cong-nghe-logistics',
      name: 'Công nghệ / Logistics',
      industryIds: ['van-tai-bien', 'hang-khong'],
      items: [
        { symbol: 'HOSE:FPT', label: 'FPT Corp', subtitle: 'Công nghệ & Xuất khẩu phần mềm' },
        { symbol: 'HOSE:CMG', label: 'CMC Corp', subtitle: 'Hạ tầng số & Viễn thông' },
        { symbol: 'HOSE:GMD', label: 'Gemadept', subtitle: 'Cảng nước sâu & Logistics' },
        { symbol: 'HOSE:HAH', label: 'Hải An', subtitle: 'Vận tải container' },
      ],
    },
  ],
};

export function resolveSectorChartPreset(sectorOrIndustryId: string): SectorChartPreset | null {
  const direct = chartPresets.sectors.find(
    (preset) =>
      preset.id === sectorOrIndustryId ||
      preset.industryIds.includes(sectorOrIndustryId)
  );
  if (direct) return direct;

  const feed = industryFeeds.find((item) => item.id === sectorOrIndustryId);
  if (!feed) return null;

  return {
    id: feed.id,
    name: feed.name,
    industryIds: [feed.id],
    items: feed.tickers.slice(0, 4).map((ticker) => ({
      symbol: formatVietnamSymbol(ticker),
      label: ticker,
      subtitle: `Cổ phiếu ngành ${feed.name}`,
    })),
  };
}

export const dailyWatchlistGroups: readonly DailyWatchlistGroup[] = [
  {
    id: 'ngan-hang',
    label: 'Ngân hàng',
    symbols: [
      { ticker: 'VCB', tvSymbol: 'HOSE:VCB', displayName: 'VCB · Vietcombank' },
      { ticker: 'CTG', tvSymbol: 'HOSE:CTG', displayName: 'CTG · VietinBank' },
      { ticker: 'MBB', tvSymbol: 'HOSE:MBB', displayName: 'MBB · MBBank' },
      { ticker: 'TCB', tvSymbol: 'HOSE:TCB', displayName: 'TCB · Techcombank' },
    ],
  },
  {
    id: 'thep-vlxd',
    label: 'Thép/VLXD',
    symbols: [
      { ticker: 'HPG', tvSymbol: 'HOSE:HPG', displayName: 'HPG · Hòa Phát' },
      { ticker: 'HSG', tvSymbol: 'HOSE:HSG', displayName: 'HSG · Hoa Sen' },
      { ticker: 'NKG', tvSymbol: 'HOSE:NKG', displayName: 'NKG · Nam Kim' },
      { ticker: 'VCG', tvSymbol: 'HOSE:VCG', displayName: 'VCG · Vinaconex' },
    ],
  },
  {
    id: 'bat-dong-san',
    label: 'BĐS',
    symbols: [
      { ticker: 'VHM', tvSymbol: 'HOSE:VHM', displayName: 'VHM · Vinhomes' },
      { ticker: 'VIC', tvSymbol: 'HOSE:VIC', displayName: 'VIC · Vingroup' },
      { ticker: 'NLG', tvSymbol: 'HOSE:NLG', displayName: 'NLG · Nam Long' },
      { ticker: 'KDH', tvSymbol: 'HOSE:KDH', displayName: 'KDH · Khang Điền' },
    ],
  },
  {
    id: 'chung-khoan-cong-nghe',
    label: 'Chứng khoán & Công nghệ',
    symbols: [
      { ticker: 'SSI', tvSymbol: 'HOSE:SSI', displayName: 'SSI · Chứng khoán SSI' },
      { ticker: 'VCI', tvSymbol: 'HOSE:VCI', displayName: 'VCI · Vietcap' },
      { ticker: 'HCM', tvSymbol: 'HOSE:HCM', displayName: 'HCM · Chứng khoán HSC' },
      { ticker: 'FPT', tvSymbol: 'HOSE:FPT', displayName: 'FPT · Tập đoàn FPT' },
    ],
  },
];

export const siteConfig = {
  substackUrl,
  substackRssUrl,
  defaultUtm,
  radarFeedUrl:
    'https://raw.githubusercontent.com/PhuocCaoData/HPNews/main/public/data/radar_feed.json',
  radarRefreshMs: 1800000,

  brand: {
    name: 'HP News',
    wordmark: 'HP NEWS',
    tagline: 'Dữ liệu chuẩn xác. Góc nhìn độc lập.',
    editionLabel: 'Ấn bản Việt Nam',
    editor: 'HP News',
    clarityProjectId: '',
    substackUrl: buildTrackedUrl(substackUrl, {
      medium: 'feed',
      campaign: 'daily',
      content: 'brand_substack',
    }),
    zaloUrl: buildTrackedUrl('https://zalo.me/0359545097', {
      medium: 'feed',
      campaign: 'daily',
      content: 'brand_room_zalo',
    }),
    openAccountUrl: buildTrackedUrl('https://zalo.me/0359545097?intent=open_account', {
      medium: 'feed',
      campaign: 'account_opening',
      content: 'brand_mo_tai_khoan',
    }),
  },

  ctaLinks: {
    header: {
      zalo: buildTrackedUrl('https://zalo.me/0359545097', {
        medium: 'header',
        campaign: 'daily',
        content: 'header_room_zalo',
      }),
      newsletter: buildTrackedUrl(substackUrl, {
        medium: 'header',
        campaign: 'daily',
        content: 'header_nhan_ban_tin',
      }),
      chuyenSau: buildTrackedUrl(substackUrl, {
        medium: 'top_nav',
        campaign: 'deep_dive',
        content: 'nav_chuyen_sau',
      }),
    },
    substackCard: {
      signup: buildTrackedUrl(substackUrl, {
        medium: 'substack_card',
        campaign: 'sunday_newsletter',
        content: 'card_substack_signup',
      }),
    },
    footer: {
      newsletter: buildTrackedUrl(substackUrl, {
        medium: 'footer',
        campaign: 'sunday_newsletter',
        content: 'footer_nhan_ban_tin',
      }),
      zalo: buildTrackedUrl('https://zalo.me/0359545097', {
        medium: 'footer',
        campaign: 'daily',
        content: 'footer_room_zalo',
      }),
      chuyenSau: buildTrackedUrl(substackUrl, {
        medium: 'footer',
        campaign: 'deep_dive',
        content: 'footer_chuyen_sau',
      }),
      openAccount: buildTrackedUrl('https://zalo.me/0359545097?intent=open_account', {
        medium: 'footer',
        campaign: 'account_opening',
        content: 'footer_mo_tai_khoan',
      }),
    },
    drawer: {
      zalo: buildTrackedUrl('https://zalo.me/0359545097', {
        medium: 'mobile_drawer',
        campaign: 'daily',
        content: 'drawer_room_zalo',
      }),
      newsletter: buildTrackedUrl(substackUrl, {
        medium: 'mobile_drawer',
        campaign: 'sunday_newsletter',
        content: 'drawer_nhan_ban_tin',
      }),
      chuyenSau: buildTrackedUrl(substackUrl, {
        medium: 'mobile_drawer',
        campaign: 'deep_dive',
        content: 'drawer_chuyen_sau',
      }),
      openAccount: buildTrackedUrl('https://zalo.me/0359545097?intent=open_account', {
        medium: 'drawer',
        campaign: 'account_opening',
        content: 'drawer_mo_tai_khoan',
      }),
    },
    articleScrollCta: buildTrackedUrl(substackUrl, {
      medium: 'article_scroll_cta',
      campaign: 'sunday_briefing',
      content: 'scroll_65_bar',
    }),
  },

  navLinks: {
    zalo: {
      label: 'Room Zalo',
      url: buildTrackedUrl('https://zalo.me/0359545097', {
        medium: 'article_reader',
        campaign: 'daily',
        content: 'reader_room_zalo',
      }),
    } as NavActionLink,
    newsletter: {
      label: 'Nhận Bản Tin',
      url: buildTrackedUrl(substackUrl, {
        medium: 'article_reader',
        campaign: 'daily',
        content: 'reader_nhan_ban_tin',
      }),
    } as NavActionLink,
    openAccount: {
      label: 'Mở Tài Khoản',
      url: buildTrackedUrl('https://zalo.me/0359545097?intent=open_account', {
        medium: 'article_reader',
        campaign: 'account_opening',
        content: 'reader_mo_tai_khoan',
      }),
    } as NavActionLink,
  },

  marketTicker: [
    {
      id: 'vnindex',
      name: 'VN-Index',
      value: '1.268,45',
      change: '+0,64%',
      status: 'up',
    },
    {
      id: 'vn30',
      name: 'VN30',
      value: '1.331,18',
      change: '+0,82%',
      status: 'up',
    },
    {
      id: 'usdvnd',
      name: 'USD/VND',
      value: '25.385',
      change: '-0,12%',
      status: 'down',
    },
    {
      id: 'brent',
      name: 'Dầu Brent',
      value: '73,40',
      change: '-0,85%',
      status: 'down',
    },
  ] as MarketTickerItem[],

  navSections: [
    'Trang chủ',
    'Vĩ mô',
    'Ngành',
    'Cổ phiếu',
  ] as readonly NavSection[],

  mainNavItems: [
    { id: 'trang-chu', label: 'Trang chủ', section: 'Trang chủ' },
    { id: 'vi-mo', label: 'Vĩ mô', section: 'Vĩ mô' },
    { id: 'nganh', label: 'Ngành', section: 'Ngành', hasIndustryDropdown: true },
    { id: 'co-phieu', label: 'Cổ phiếu', section: 'Cổ phiếu' },
    {
      id: 'chuyen-sau',
      label: 'Chuyên sâu',
      externalUrl: buildTrackedUrl(substackUrl, {
        medium: 'top_nav',
        campaign: 'deep_dive',
        content: 'nav_chuyen_sau',
      }),
    },
  ] as readonly MainNavItem[],

  industryGroups: [
    {
      id: 'tai-chinh-bds',
      label: 'Tài chính – BĐS',
      industryIds: ['ngan-hang', 'chung-khoan', 'bat-dong-san'],
    },
    {
      id: 'vat-lieu-cong-nghiep',
      label: 'Vật liệu – Công nghiệp',
      industryIds: ['thep', 'hoa-chat', 'nhua', 'phan-bon', 'det-may'],
    },
    {
      id: 'nang-luong-ha-tang',
      label: 'Năng lượng – Hạ tầng',
      industryIds: ['dien', 'dau-khi', 'xay-dung', 'van-tai-bien', 'hang-khong'],
    },
    {
      id: 'tieu-dung-nong-nghiep',
      label: 'Tiêu dùng – Nông nghiệp',
      industryIds: ['bia', 'ca-tra', 'chan-nuoi', 'cao-su', 'duong'],
    },
  ] as readonly IndustryGroup[],
  industryFeeds,
  dailyWatchlistGroups,
  chartPresets,
  fallbackArticles,
  editorsPicks,

  /** Danh sách hợp nhất để phục vụ tìm kiếm, lọc chuyên mục, Đọc nhiều nhất và Reader View */
  articles: [...fallbackArticles, ...editorsPicks] as FTArticle[],

  disclaimer:
    'Tuyên bố miễn trừ trách nhiệm: Toàn bộ bài viết, dữ liệu thị trường và góc nhìn phân tích trên HP News chỉ nhằm mục đích cung cấp thông tin tham khảo và chia sẻ nghiên cứu độc lập. Đây không phải là lời khuyên đầu tư, khuyến nghị mua hoặc bán bất kỳ mã chứng khoán nào và hoàn toàn không cam kết hay đảm bảo tỷ suất sinh lời. Mọi quyết định giao dịch đều tiềm ẩn rủi ro và thuộc trách nhiệm riêng của nhà đầu tư.',
};
