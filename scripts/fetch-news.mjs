import fs from 'node:fs';
import path from 'node:path';

const OUT_FILE = path.join(process.cwd(), 'public', 'data', 'news.json');
const CONFIG_FILE = path.join(process.cwd(), 'src', 'config', 'siteConfig.ts');
const MAX_AGE_DAYS = 185;
const PER_SOURCE_LIMIT = 15;
const PER_INDUSTRY_LIMIT = 80;

const JUNK_TITLE_REGEX = /^(tin tức|trang chủ|thông báo|giới thiệu|sự kiện|chuyên mục)$/i;
const ADMIN_BLACKLIST_REGEX =
  /(đảng ủy|xây dựng đảng|công tác đảng|chi bộ|đoàn thanh niên|công đoàn|hội phụ nữ|học tập và làm theo|đại hội đảng|thi đua yêu nước|đoàn thể|mặt trận tổ quốc)/i;
const GENERAL_NOISE_REGEX =
  /(tai nạn|tử vong|va chạm giao thông|cháy nổ|hình sự|khởi tố|bắt tạm giam|truy nã|công an điều tra|bóng đá|thể thao|sea games|world cup|văn nghệ|ca sĩ|hoa hậu|lễ hội|hội khỏe)/i;

const INDUSTRY_BLACKLIST_REGEX = {
  thep: /(bộ đội|đặc công|quân khu|chiến sĩ|diễn tập|quốc phòng|triển lãm quốc phòng|bản lĩnh thép|tinh thần thép|ý chí thép)/i,
  'ngan-hang': /(heo hơi|lợn hơi|giá heo|giá lợn|nvidia|xe điện|ra mắt xe)/i,
};

// 18 ngành chuẩn chuỗi giá trị SSI — mỗi nguồn fetch riêng để không bị 1 nguồn độc chiếm
const INDUSTRIES = [
  {
    fallbackId: 'hang-khong',
    name: 'Hàng không',
    sources: [
      { domain: 'caa.gov.vn', name: 'Cục Hàng không VN', q: 'site:caa.gov.vn', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("hàng không" OR "sân bay" OR "ACV")', lang: 'vi' },
      { domain: 'baoxaydung.com.vn', name: 'Báo Xây dựng', q: 'site:baoxaydung.com.vn ("sân bay" OR "hàng không" OR "Long Thành")', lang: 'vi' },
      { domain: 'iata.org', name: 'IATA', q: 'site:iata.org (passenger OR cargo OR aviation)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'hoa-chat',
    name: 'Hóa chất',
    sources: [
      { domain: 'vinachem.com.vn', name: 'Vinachem', q: 'site:vinachem.com.vn', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("hóa chất" OR "phốt pho" OR "xút")', lang: 'vi' },
      { domain: 'moit.gov.vn', name: 'Bộ Công Thương', q: 'site:moit.gov.vn ("hóa chất" OR "công nghiệp hóa chất")', lang: 'vi' },
      { domain: 'icis.com', name: 'ICIS', q: 'site:icis.com (chemical OR caustic OR phosphorus)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'ngan-hang',
    name: 'Ngân hàng',
    sources: [
      { domain: 'sbv.gov.vn', name: 'Ngân hàng Nhà nước', q: 'site:sbv.gov.vn -"heo hơi" -"lợn hơi" -nvidia -"xe điện"', lang: 'vi' },
      { domain: 'thoibaonganhang.vn', name: 'Thời báo Ngân hàng', q: 'site:thoibaonganhang.vn ("tín dụng" OR "lãi suất" OR "tỷ giá" OR "nợ xấu") -"heo hơi" -"lợn hơi" -nvidia -"xe điện" -"ra mắt xe"', lang: 'vi' },
      { domain: 'thoibaotaichinhvietnam.vn', name: 'Thời báo Tài chính VN', q: 'site:thoibaotaichinhvietnam.vn ("ngân hàng" OR "lãi suất" OR "tín dụng") -"heo hơi" -"lợn hơi" -nvidia -"xe điện" -"ra mắt xe"', lang: 'vi' },
      { domain: 'imf.org', name: 'IMF', q: 'site:imf.org (Vietnam OR banking OR monetary)', lang: 'en' },
      { domain: 'bis.org', name: 'BIS', q: 'site:bis.org (banking OR credit OR central bank)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'nhua',
    name: 'Nhựa',
    sources: [
      { domain: 'vpas.vn', name: 'Hiệp hội Nhựa VN', q: 'site:vpas.vn', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("ngành nhựa" OR "hạt nhựa" OR "bao bì nhựa")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("ngành nhựa" OR "hóa dầu" OR "nhựa tái chế")', lang: 'vi' },
      { domain: 'icis.com', name: 'ICIS', q: 'site:icis.com (PVC OR polypropylene OR polyethylene)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'dien',
    name: 'Điện',
    sources: [
      { domain: 'evn.com.vn', name: 'EVN', q: 'site:evn.com.vn', lang: 'vi' },
      { domain: 'nangluongvietnam.vn', name: 'Năng lượng Việt Nam', q: 'site:nangluongvietnam.vn ("điện lực" OR "thủy điện" OR "điện khí" OR "quy hoạch điện")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("giá điện" OR "EVN" OR "điện tái tạo")', lang: 'vi' },
      { domain: 'iea.org', name: 'IEA', q: 'site:iea.org (electricity OR power OR renewable)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'thep',
    name: 'Thép',
    sources: [
      { domain: 'vsa.com.vn', name: 'Hiệp hội Thép VN', q: 'site:vsa.com.vn ("ngành thép" OR "giá thép" OR "thép xây dựng" OR "HRC" OR "tôn mạ" OR "Hòa Phát") -"bộ đội" -"đặc công" -"quân khu" -"chiến sĩ" -"diễn tập"', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("ngành thép" OR "giá thép" OR "thép xây dựng" OR "HRC" OR "tôn mạ" OR "Hòa Phát") -"bộ đội" -"đặc công" -"quân khu" -"chiến sĩ" -"diễn tập"', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("ngành thép" OR "giá thép" OR "thép xây dựng" OR "HRC" OR "tôn mạ" OR "Hòa Phát") -"bộ đội" -"đặc công" -"quân khu" -"chiến sĩ" -"diễn tập"', lang: 'vi' },
      { domain: 'worldsteel.org', name: 'Worldsteel', q: 'site:worldsteel.org (steel OR crude steel)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'van-tai-bien',
    name: 'Vận tải biển',
    sources: [
      { domain: 'vinamarine.gov.vn', name: 'Cục Hàng hải VN', q: 'site:vinamarine.gov.vn', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("cảng biển" OR "vận tải biển" OR "logistics")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("cước vận tải biển" OR "cảng biển" OR "container")', lang: 'vi' },
      { domain: 'drewry.co.uk', name: 'Drewry', q: 'site:drewry.co.uk (container OR freight)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'xay-dung',
    name: 'Xây dựng',
    sources: [
      { domain: 'baoxaydung.com.vn', name: 'Báo Xây dựng', q: 'site:baoxaydung.com.vn ("đầu tư công" OR "hạ tầng" OR "vật liệu xây dựng" OR "xi măng")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("đầu tư công" OR "cao tốc" OR "xây dựng hạ tầng")', lang: 'vi' },
      { domain: 'thoibaotaichinhvietnam.vn', name: 'Thời báo Tài chính VN', q: 'site:thoibaotaichinhvietnam.vn ("giải ngân đầu tư công")', lang: 'vi' },
    ],
  },
  {
    fallbackId: 'bat-dong-san',
    name: 'Bất động sản',
    sources: [
      { domain: 'reatimes.vn', name: 'VNREA / Reatimes', q: 'site:reatimes.vn ("thị trường bất động sản" OR "khu công nghiệp" OR "nhà ở")', lang: 'vi' },
      { domain: 'baoxaydung.com.vn', name: 'Báo Xây dựng', q: 'site:baoxaydung.com.vn ("bất động sản" OR "Luật Đất đai" OR "nhà ở xã hội")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("thị trường bất động sản" OR "khu công nghiệp")', lang: 'vi' },
      { domain: 'savills.com.vn', name: 'Savills VN', q: 'site:savills.com.vn', lang: 'vi' },
    ],
  },
  {
    fallbackId: 'bia',
    name: 'Bia',
    sources: [
      { domain: 'douongvietnam.vn', name: 'Hiệp hội Bia Rượu NGK', q: 'site:douongvietnam.vn ("bia" OR "thuế tiêu thụ đặc biệt")', lang: 'vi' },
      { domain: 'thoibaotaichinhvietnam.vn', name: 'Thời báo Tài chính VN', q: 'site:thoibaotaichinhvietnam.vn ("bia" OR "thuế tiêu thụ đặc biệt")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("ngành bia" OR "đồ uống")', lang: 'vi' },
    ],
  },
  {
    fallbackId: 'ca-tra',
    name: 'Cá tra',
    sources: [
      { domain: 'vasep.com.vn', name: 'VASEP', q: 'site:vasep.com.vn ("cá tra" OR "thủy sản")', lang: 'vi' },
      { domain: 'nongnghiep.vn', name: 'Báo Nông nghiệp VN', q: 'site:nongnghiep.vn ("cá tra" OR "xuất khẩu thủy sản")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("cá tra" OR "thủy sản")', lang: 'vi' },
      { domain: 'undercurrentnews.com', name: 'Undercurrent News', q: 'site:undercurrentnews.com (pangasius OR Vietnam seafood)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'det-may',
    name: 'Dệt may',
    sources: [
      { domain: 'vietnamtextile.org.vn', name: 'VITAS', q: 'site:vietnamtextile.org.vn', lang: 'vi' },
      { domain: 'vinatex.com.vn', name: 'Vinatex', q: 'site:vinatex.com.vn', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("dệt may" OR "đơn hàng dệt may")', lang: 'vi' },
      { domain: 'just-style.com', name: 'Just Style', q: 'site:just-style.com (Vietnam OR apparel)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'phan-bon',
    name: 'Phân bón',
    sources: [
      { domain: 'vinachem.com.vn', name: 'Vinachem', q: 'site:vinachem.com.vn ("phân bón" OR "ure" OR "DAP")', lang: 'vi' },
      { domain: 'nongnghiep.vn', name: 'Báo Nông nghiệp VN', q: 'site:nongnghiep.vn ("phân bón" OR "giá phân bón" OR "ure")', lang: 'vi' },
      { domain: 'thoibaotaichinhvietnam.vn', name: 'Thời báo Tài chính VN', q: 'site:thoibaotaichinhvietnam.vn ("phân bón" OR "thuế GTGT phân bón")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("phân bón" OR "xuất khẩu phân bón")', lang: 'vi' },
    ],
  },
  {
    fallbackId: 'cao-su',
    name: 'Cao su',
    sources: [
      { domain: 'vra.com.vn', name: 'Hiệp hội Cao su VN', q: 'site:vra.com.vn', lang: 'vi' },
      { domain: 'nongnghiep.vn', name: 'Báo Nông nghiệp VN', q: 'site:nongnghiep.vn ("cao su" OR "giá mủ cao su")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("xuất khẩu cao su" OR "giá cao su")', lang: 'vi' },
      { domain: 'anrpc.org', name: 'ANRPC', q: 'site:anrpc.org (natural rubber)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'chan-nuoi',
    name: 'Chăn nuôi',
    sources: [
      { domain: 'nongnghiep.vn', name: 'Báo Nông nghiệp VN', q: 'site:nongnghiep.vn ("chăn nuôi" OR "giá lợn hơi" OR "thức ăn chăn nuôi")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("chăn nuôi" OR "dịch tả lợn" OR "thịt lợn")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("giá lợn hơi" OR "chăn nuôi")', lang: 'vi' },
      { domain: 'fao.org', name: 'FAO', q: 'site:fao.org (meat OR grain OR food price index)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'chung-khoan',
    name: 'Chứng khoán',
    sources: [
      { domain: 'ssc.gov.vn', name: 'Ủy ban CK Nhà nước', q: 'site:ssc.gov.vn', lang: 'vi' },
      { domain: 'thoibaotaichinhvietnam.vn', name: 'Thời báo Tài chính VN', q: 'site:thoibaotaichinhvietnam.vn ("chứng khoán" OR "nâng hạng" OR "KRX" OR "VN-Index")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("thị trường chứng khoán" OR "nâng hạng thị trường")', lang: 'vi' },
      { domain: 'thoibaonganhang.vn', name: 'Thời báo Ngân hàng', q: 'site:thoibaonganhang.vn ("thị trường chứng khoán" OR "trái phiếu doanh nghiệp")', lang: 'vi' },
    ],
  },
  {
    fallbackId: 'dau-khi',
    name: 'Dầu khí',
    sources: [
      { domain: 'pvn.vn', name: 'Petrovietnam', q: 'site:pvn.vn', lang: 'vi' },
      { domain: 'nangluongvietnam.vn', name: 'Năng lượng Việt Nam', q: 'site:nangluongvietnam.vn ("dầu khí" OR "Lô B" OR "lọc dầu" OR "LNG")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("giá xăng dầu" OR "dầu khí" OR "LNG")', lang: 'vi' },
      { domain: 'eia.gov', name: 'EIA', q: 'site:eia.gov (crude oil OR Brent OR natural gas)', lang: 'en' },
      { domain: 'opec.org', name: 'OPEC', q: 'site:opec.org (oil market)', lang: 'en' },
    ],
  },
  {
    fallbackId: 'duong',
    name: 'Đường',
    sources: [
      { domain: 'nongnghiep.vn', name: 'Báo Nông nghiệp VN', q: 'site:nongnghiep.vn ("mía đường" OR "giá đường")', lang: 'vi' },
      { domain: 'congthuong.vn', name: 'Báo Công Thương', q: 'site:congthuong.vn ("mía đường" OR "chống bán phá giá đường" OR "ngành đường")', lang: 'vi' },
      { domain: 'baochinhphu.vn', name: 'Báo Chính phủ', q: 'site:baochinhphu.vn ("mía đường" OR "ngành đường")', lang: 'vi' },
      { domain: 'isosugar.org', name: 'ISO Sugar', q: 'site:isosugar.org (sugar)', lang: 'en' },
    ],
  },
];

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}

function cleanText(str = '') {
  return decodeEntities(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanExcerpt(raw = '', title = '') {
  // Giải mã 2 lớp để xóa sạch thẻ <a href=...> bị mã hóa trong RSS Google News
  const stripped = decodeEntities(decodeEntities(raw))
    .replace(/<[^>]+>/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!stripped) return '';
  if (
    stripped.includes('href=') ||
    stripped.includes('<a') ||
    stripped.toLowerCase().startsWith('bản tin chính thức từ') ||
    stripped.toLowerCase().startsWith('bản tin mới từ nguồn chính thức')
  ) {
    return '';
  }
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9\u00c0-\u1ef9]+/g, '');
  const normTitle = norm(title);
  const normStripped = norm(stripped);
  if (!normStripped || (normTitle && (normStripped === normTitle || normStripped.startsWith(normTitle.slice(0, 28))))) {
    return '';
  }
  return stripped.slice(0, 180);
}

function isValidIndustryTitle(title = '', industryKey = '') {
  if (!title || title.length < 18) return false;
  if (JUNK_TITLE_REGEX.test(title)) return false;
  if (ADMIN_BLACKLIST_REGEX.test(title)) return false;
  if (GENERAL_NOISE_REGEX.test(title)) return false;
  const industryRegex = INDUSTRY_BLACKLIST_REGEX[industryKey];
  if (industryRegex && industryRegex.test(title)) return false;
  return true;
}

function getTag(xml, tag) {
  const m = xml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  return m ? m[1] : '';
}

function parseRssXml(xml, { filterJunk = true, industryKey = '' } = {}) {
  const items = [];
  const matches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || [];
  for (const block of matches) {
    const rawTitle = cleanText(getTag(block, 'title'));
    const link = decodeEntities(getTag(block, 'link')).replace(/\s+/g, '');
    const pubDateRaw = cleanText(getTag(block, 'pubDate'));
    const rawDesc = getTag(block, 'description');
    const sourceName = cleanText(getTag(block, 'source'));
    const encMatch =
      block.match(/<enclosure[^>]+url=["']([^"']+)["']/i) ||
      block.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
      rawDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
    const pubDate =
      pubDateRaw && !Number.isNaN(Date.parse(pubDateRaw))
        ? new Date(pubDateRaw).toISOString()
        : new Date().toISOString();

    if (!rawTitle || !link) continue;
    const cleanTitle =
      sourceName && rawTitle.endsWith(` - ${sourceName}`)
        ? rawTitle.slice(0, -(sourceName.length + 3)).trim()
        : rawTitle;

    if (filterJunk && !isValidIndustryTitle(cleanTitle, industryKey)) continue;

    items.push({
      title: cleanTitle,
      url: link,
      pubDate,
      excerpt: cleanExcerpt(rawDesc, cleanTitle),
      sourceName,
      imageUrl: encMatch ? encMatch[1] : '',
    });
  }
  return items;
}

async function fetchXml(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HPNewsBot/1.0)' },
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

function readSiteConfigMeta() {
  const idByName = {};
  let substackRssUrl = 'https://hpnews.substack.com/feed';
  if (!fs.existsSync(CONFIG_FILE)) return { idByName, substackRssUrl };

  const text = fs.readFileSync(CONFIG_FILE, 'utf8');
  const subMatch = text.match(/substackRssUrl\s*:\s*['"`]([^'"`]+)['"`]/);
  if (subMatch) substackRssUrl = subMatch[1];

  const r1 = /\{[^{}]*id\s*:\s*['"`]([^'"`]+)['"`][^{}]*name\s*:\s*['"`]([^'"`]+)['"`][^{}]*\}/g;
  const r2 = /\{[^{}]*name\s*:\s*['"`]([^'"`]+)['"`][^{}]*id\s*:\s*['"`]([^'"`]+)['"`][^{}]*\}/g;
  let m;
  while ((m = r1.exec(text)) !== null) idByName[m[2].trim().toLowerCase()] = m[1].trim();
  while ((m = r2.exec(text)) !== null) idByName[m[1].trim().toLowerCase()] = m[2].trim();
  return { idByName, substackRssUrl };
}

function buildGoogleNewsUrl(q, lang) {
  const fullQ = `${q} when:180d`;
  const params = lang === 'en' ? 'hl=en-US&gl=US&ceid=US:en' : 'hl=vi&gl=VN&ceid=VN:vi';
  return `https://news.google.com/rss/search?q=${encodeURIComponent(fullQ)}&${params}`;
}

function dedupeAndSort(items, maxCount, { filterJunk = true, industryKey = '' } = {}) {
  const cutoff = Date.now() - MAX_AGE_DAYS * 86400 * 1000;
  const seen = new Set();
  const result = [];
  for (const it of items) {
    if (filterJunk && !isValidIndustryTitle(it.title, industryKey)) continue;
    const ts = Date.parse(it.pubDate || '');
    if (!Number.isNaN(ts) && ts < cutoff) continue;
    const key = it.title.toLowerCase().replace(/[^a-z0-9\u00c0-\u1ef9]+/g, '').slice(0, 60);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...it,
      excerpt: cleanExcerpt(it.excerpt || '', it.title),
    });
  }
  result.sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
  return result.slice(0, maxCount);
}

async function main() {
  const { idByName, substackRssUrl } = readSiteConfigMeta();
  const prev = fs.existsSync(OUT_FILE)
    ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8'))
    : { substack: [], industries: {} };

  // 1. Kéo Substack cá nhân
  let substackItems = prev.substack || [];
  if (substackRssUrl) {
    const xml = await fetchXml(substackRssUrl);
    const parsed = parseRssXml(xml, { filterJunk: false }).map((it, idx) => ({
      id: `sub-${idx}-${Date.parse(it.pubDate)}`,
      title: it.title,
      excerpt: it.excerpt,
      url: it.url,
      pubDate: it.pubDate,
      imageUrl: it.imageUrl,
      sourceName: 'HP News Substack',
      sourceDomain: 'substack.com',
    }));
    if (parsed.length > 0) {
      substackItems = dedupeAndSort([...parsed, ...substackItems], 30, { filterJunk: false });
    }
  }

  // 2. Kéo 18 ngành — tách riêng từng nguồn và dọn sạch dữ liệu cũ
  const industriesOut = { ...(prev.industries || {}) };
  for (const ind of INDUSTRIES) {
    const key = idByName[ind.name.toLowerCase()] || ind.fallbackId;
    const collected = [];
    for (const src of ind.sources) {
      const url = buildGoogleNewsUrl(src.q, src.lang);
      const xml = await fetchXml(url);
      const parsed = parseRssXml(xml, { filterJunk: true, industryKey: key })
        .slice(0, PER_SOURCE_LIMIT)
        .map((it, i) => ({
          id: `${key}-${src.domain}-${i}-${Date.parse(it.pubDate)}`,
          title: it.title,
          excerpt: it.excerpt,
          url: it.url,
          pubDate: it.pubDate,
          sourceName: src.name,
          sourceDomain: src.domain,
        }));
      collected.push(...parsed);
      await new Promise((r) => setTimeout(r, 350));
    }
    const merged = dedupeAndSort(
      [...collected, ...(industriesOut[key] || [])],
      PER_INDUSTRY_LIMIT,
      { filterJunk: true, industryKey: key }
    );
    industriesOut[key] = merged;
    console.log(`[${key}] ${ind.name}: ${merged.length} bài`);
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(
    OUT_FILE,
    JSON.stringify(
      { updatedAt: new Date().toISOString(), substack: substackItems, industries: industriesOut },
      null,
      2
    ),
    'utf8'
  );
  console.log('Đã ghi xong public/data/news.json');
}

main();
