// Direct Wikipedia REST API implementation
// More reliable than npm packages - uses official Wikimedia REST API

const WIKI_API_BASE = 'https://en.wikipedia.org/api/rest_v1';
const WIKI_ACTION_API = 'https://en.wikipedia.org/w/api.php';

const headers = {
  'User-Agent': 'WikiMind/1.0 (https://wikimind.app; contact@wikimind.app)',
  'Accept': 'application/json',
};

export interface WikiArticle {
  title: string;
  summary: string;
  content: string;
  url: string;
  image?: string;
  categories: string[];
}

export interface WikiSearchResult {
  title: string;
  pageid: number;
  snippet?: string;
}

// Search Wikipedia articles using Action API
export async function searchWikipedia(query: string, limit = 10): Promise<WikiSearchResult[]> {
  try {
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: query,
      srlimit: limit.toString(),
      format: 'json',
      origin: '*',
    });

    const res = await fetch(`${WIKI_ACTION_API}?${params}`, { headers });
    if (!res.ok) throw new Error(`Search failed: ${res.status}`);

    const data = await res.json();
    return (data.query?.search || []).map((item: { title: string; pageid: number; snippet?: string }) => ({
      title: item.title,
      pageid: item.pageid,
      snippet: item.snippet?.replace(/<[^>]*>/g, ''),
    }));
  } catch (error) {
    console.error('Wikipedia search error:', error);
    return [];
  }
}

// Get article summary using REST API
export async function getArticleSummary(title: string): Promise<string> {
  try {
    const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));
    const res = await fetch(`${WIKI_API_BASE}/page/summary/${encodedTitle}`, { headers });

    if (!res.ok) {
      console.error(`Summary fetch failed: ${res.status}`);
      return '';
    }

    const data = await res.json();
    return data.extract || '';
  } catch (error) {
    console.error('Wikipedia summary error:', error);
    return '';
  }
}

// Get full article with summary, content URL, and image
export async function getArticle(title: string): Promise<WikiArticle | null> {
  try {
    const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));
    const summaryRes = await fetch(`${WIKI_API_BASE}/page/summary/${encodedTitle}`, { headers });

    if (!summaryRes.ok) {
      console.error(`Article fetch failed: ${summaryRes.status}`);
      return null;
    }

    const summaryData = await summaryRes.json();

    return {
      title: summaryData.title || title,
      summary: summaryData.extract || '',
      content: summaryData.extract || '',
      url: summaryData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodedTitle}`,
      image: summaryData.thumbnail?.source,
      categories: [],
    };
  } catch (error) {
    console.error('Wikipedia article error:', error);
    return null;
  }
}

// Get full article with sections for reading view
export async function getFullArticle(title: string): Promise<{
  title: string;
  summary: string;
  image?: string;
  url: string;
  sections: { id: string; title: string; level: number; content: string }[];
} | null> {
  try {
    const encodedTitle = encodeURIComponent(title.replace(/ /g, '_'));

    // Get summary for image and basic info
    const summaryRes = await fetch(`${WIKI_API_BASE}/page/summary/${encodedTitle}`, { headers });
    let summaryData: { title?: string; extract?: string; thumbnail?: { source: string }; content_urls?: { desktop?: { page: string } } } = {};
    if (summaryRes.ok) {
      summaryData = await summaryRes.json();
    }

    // Use Action API to get parsed sections
    const parseParams = new URLSearchParams({
      action: 'parse',
      page: title,
      prop: 'sections',
      format: 'json',
      origin: '*',
    });

    const parseRes = await fetch(`${WIKI_ACTION_API}?${parseParams}`, { headers });
    if (!parseRes.ok) {
      return {
        title: summaryData.title || title,
        summary: summaryData.extract || '',
        image: summaryData.thumbnail?.source,
        url: summaryData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodedTitle}`,
        sections: [],
      };
    }

    const parseData = await parseRes.json();
    const tocSections = parseData.parse?.sections || [];

    const sections: { id: string; title: string; level: number; content: string }[] = [];

    // Fetch intro section (section 0)
    const introParams = new URLSearchParams({
      action: 'parse',
      page: title,
      section: '0',
      prop: 'text',
      format: 'json',
      origin: '*',
      disableeditsection: 'true',
    });

    const introRes = await fetch(`${WIKI_ACTION_API}?${introParams}`, { headers });
    if (introRes.ok) {
      const introData = await introRes.json();
      const introHtml = introData.parse?.text?.['*'] || '';
      const cleanedIntro = cleanHtml(introHtml);
      if (cleanedIntro.trim().length > 50) {
        sections.push({
          id: 'introduction',
          title: 'Introduction',
          level: 1,
          content: cleanedIntro,
        });
      }
    }

    // Fetch each main section individually - include references as final section
    const endSections = ['see_also', 'external_links', 'notes', 'further_reading', 'bibliography'];
    let foundReferences = false;

    for (const sec of tocSections) {
      if (!sec.line || !sec.index) continue;
      // Stop after references (skip see also, external links, etc.)
      if (endSections.includes(sec.anchor?.toLowerCase() || '')) break;
      if (sec.toclevel > 3) continue; // Include 3 levels of depth

      // Mark when we hit references - we include it but stop after
      if (sec.anchor?.toLowerCase() === 'references') {
        foundReferences = true;
      }

      const sectionParams = new URLSearchParams({
        action: 'parse',
        page: title,
        section: sec.index.toString(),
        prop: 'text',
        format: 'json',
        origin: '*',
        disableeditsection: 'true',
      });

      try {
        const sectionRes = await fetch(`${WIKI_ACTION_API}?${sectionParams}`, { headers });
        if (sectionRes.ok) {
          const sectionData = await sectionRes.json();
          const sectionHtml = sectionData.parse?.text?.['*'] || '';

          // Use different cleaning for references section
          const isReferences = sec.anchor?.toLowerCase() === 'references';
          const cleanedContent = isReferences ? cleanRefHtml(sectionHtml) : cleanHtml(sectionHtml);

          if (cleanedContent.trim().length > 30 || isReferences) {
            sections.push({
              id: sec.anchor || sec.index.toString(),
              title: sec.line.replace(/<[^>]*>/g, ''),
              level: sec.toclevel || 1,
              content: isReferences ? '<div class="references">' + cleanedContent + '</div>' : cleanedContent,
            });
          }
        }
      } catch (e) {
        console.error(`Error fetching section ${sec.index}:`, e);
      }
    }

    return {
      title: parseData.parse?.title || summaryData.title || title,
      summary: summaryData.extract || '',
      image: summaryData.thumbnail?.source,
      url: summaryData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodedTitle}`,
      sections,
    };
  } catch (error) {
    console.error('Full article error:', error);
    return null;
  }
}

// Helper to clean HTML content for display
function cleanHtml(html: string): string {
  return html
    // Remove edit links and references
    .replace(/<span class="mw-editsection">[\s\S]*?<\/span>/gi, '')
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, '')
    // Remove styles and scripts
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    // Remove navboxes, sidebars, infoboxes
    .replace(/<table[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
    .replace(/<table[^>]*class="[^"]*sidebar[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
    .replace(/<table[^>]*class="[^"]*infobox[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
    .replace(/<table[^>]*class="[^"]*vertical-navbox[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
    .replace(/<table[^>]*class="[^"]*metadata[^"]*"[^>]*>[\s\S]*?<\/table>/gi, '')
    .replace(/<div[^>]*class="[^"]*navbox[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<div[^>]*role="navigation"[^>]*>[\s\S]*?<\/div>/gi, '')
    // Remove image thumbnails (clutter)
    .replace(/<div[^>]*class="[^"]*thumb[^"]*"[^>]*>[\s\S]*?<\/div>/gi, '')
    .replace(/<figure[^>]*>[\s\S]*?<\/figure>/gi, '')
    // Fix internal Wikipedia links
    .replace(/href="\/wiki\//g, 'href="https://en.wikipedia.org/wiki/')
    .replace(/href='\/wiki\//g, "href='https://en.wikipedia.org/wiki/")
    // Remove heading tags (we add our own)
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, '');
}

// Helper to clean References section - keeps the reference list
function cleanRefHtml(html: string): string {
  return html
    // Remove edit links
    .replace(/<span class="mw-editsection">[\s\S]*?<\/span>/gi, '')
    // Remove styles and scripts
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    // Fix internal Wikipedia links
    .replace(/href="\/wiki\//g, 'href="https://en.wikipedia.org/wiki/')
    .replace(/href='\/wiki\//g, "href='https://en.wikipedia.org/wiki/")
    // Remove heading tags
    .replace(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi, '');
}

// Get related articles (links from the page)
export async function getRelatedArticles(title: string): Promise<string[]> {
  try {
    const params = new URLSearchParams({
      action: 'query',
      titles: title,
      prop: 'links',
      pllimit: '10',
      format: 'json',
      origin: '*',
    });

    const res = await fetch(`${WIKI_ACTION_API}?${params}`, { headers });
    if (!res.ok) return [];

    const data = await res.json();
    const pages = data.query?.pages || {};
    const pageId = Object.keys(pages)[0];
    const links = pages[pageId]?.links || [];

    return links.map((link: { title: string }) => link.title).filter((t: string) => !t.startsWith('Wikipedia:'));
  } catch (error) {
    console.error('Related articles error:', error);
    return [];
  }
}

// Search in different language
export async function searchInLanguage(query: string, lang: string, limit = 10): Promise<WikiSearchResult[]> {
  try {
    const apiUrl = `https://${lang}.wikipedia.org/w/api.php`;
    const params = new URLSearchParams({
      action: 'query',
      list: 'search',
      srsearch: query,
      srlimit: limit.toString(),
      format: 'json',
      origin: '*',
    });

    const res = await fetch(`${apiUrl}?${params}`, { headers });
    if (!res.ok) return [];

    const data = await res.json();
    return (data.query?.search || []).map((item: { title: string; pageid: number }) => ({
      title: item.title,
      pageid: item.pageid,
    }));
  } catch (error) {
    console.error('Language search error:', error);
    return [];
  }
}

// Get random articles for featured content
export async function getRandomArticles(count = 5): Promise<WikiArticle[]> {
  try {
    const params = new URLSearchParams({
      action: 'query',
      list: 'random',
      rnnamespace: '0',
      rnlimit: count.toString(),
      format: 'json',
      origin: '*',
    });

    const res = await fetch(`${WIKI_ACTION_API}?${params}`, { headers });
    if (!res.ok) return [];

    const data = await res.json();
    const randomPages = data.query?.random || [];

    const articles: WikiArticle[] = [];
    for (const page of randomPages.slice(0, count)) {
      const article = await getArticle(page.title);
      if (article) {
        articles.push(article);
      }
    }

    return articles;
  } catch (error) {
    console.error('Random articles error:', error);
    return [];
  }
}

// Get featured article of the day
export async function getFeaturedArticle(): Promise<WikiArticle | null> {
  try {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    const res = await fetch(`${WIKI_API_BASE}/feed/featured/${year}/${month}/${day}`, { headers });

    if (!res.ok) return null;

    const data = await res.json();
    const featured = data.tfa;

    if (!featured) return null;

    return {
      title: featured.title || '',
      summary: featured.extract || '',
      content: featured.extract || '',
      url: featured.content_urls?.desktop?.page || '',
      image: featured.thumbnail?.source,
      categories: [],
    };
  } catch (error) {
    console.error('Featured article error:', error);
    return null;
  }
}
