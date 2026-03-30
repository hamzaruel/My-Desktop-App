import { NextResponse } from 'next/server';
import axios from 'axios';
import { parseStringPromise } from 'xml2js';

export const dynamic = 'force-dynamic';

const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; SitemapExplorer/1.0)',
};

// Normalize content URLs: remove query/hash + locale prefix like /en-ca/
function normalizeUrl(url) {
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    u.pathname = u.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(\/|$)/i, '/');
    return u.toString();
  } catch (e) {
    return url;
  }
}

// Normalize sitemap URLs for duplicate detection
function normalizeSitemapUrl(url) {
  try {
    const u = new URL(url);
    u.search = '';
    u.hash = '';
    u.pathname = u.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?(\/|$)/i, '/');
    return u.toString();
  } catch (e) {
    return url;
  }
}

// Resolve relative or absolute loc URLs safely
function resolveAbsoluteUrl(loc, baseUrl) {
  try {
    return new URL(loc, baseUrl).toString();
  } catch (e) {
    return loc;
  }
}

// Prefer non-locale sitemap URL for display if available
function isLocalePath(url) {
  try {
    const pathname = new URL(url).pathname;
    return /^\/[a-z]{2}(?:-[a-z]{2})\//i.test(pathname);
  } catch {
    return false;
  }
}

function pickPreferredUrl(existingUrl, incomingUrl) {
  if (!existingUrl) return incomingUrl;

  const existingIsLocale = isLocalePath(existingUrl);
  const incomingIsLocale = isLocalePath(incomingUrl);

  if (existingIsLocale && !incomingIsLocale) return incomingUrl;
  if (!existingIsLocale && incomingIsLocale) return existingUrl;

  return incomingUrl.length < existingUrl.length ? incomingUrl : existingUrl;
}

// Detect platform
function detectPlatform(mainSitemapUrl, childSitemaps = []) {
  const allUrls = [mainSitemapUrl, ...childSitemaps].join(' ').toLowerCase();

  if (
    allUrls.includes('wp-sitemap') ||
    allUrls.includes('post-sitemap') ||
    allUrls.includes('page-sitemap') ||
    allUrls.includes('category-sitemap') ||
    allUrls.includes('post_tag') ||
    allUrls.includes('author-sitemap') ||
    allUrls.includes('news-sitemap')
  ) {
    return 'wordpress';
  }

  if (
    allUrls.includes('sitemap_products') ||
    allUrls.includes('sitemap_collections') ||
    allUrls.includes('sitemap_pages') ||
    allUrls.includes('sitemap_blogs')
  ) {
    return 'shopify';
  }

  // Default labels should stay Shopify-style unless it is clearly WordPress
  return 'shopify';
}

// Extract URLs from XML urlset
function extractUrls(parsedXml, baseUrl) {
  try {
    if (parsedXml?.urlset?.url) {
      return parsedXml.urlset.url
        .map((u) => u?.loc?.[0])
        .filter(Boolean)
        .map((loc) => resolveAbsoluteUrl(loc, baseUrl));
    }
    return [];
  } catch (error) {
    return [];
  }
}

// Extract child sitemap references from sitemap index
function extractSitemaps(parsedXml, baseUrl) {
  try {
    if (parsedXml?.sitemapindex?.sitemap) {
      return parsedXml.sitemapindex.sitemap
        .map((sitemap) => sitemap?.loc?.[0])
        .filter(Boolean)
        .map((loc) => resolveAbsoluteUrl(loc, baseUrl));
    }
    return [];
  } catch (error) {
    return [];
  }
}

// Categorize sitemap type
// Keep frontend-compatible keys:
// products, collections, blogs, pages, other
function categorizeSitemap(url) {
  const urlLower = url.toLowerCase();

  // Products
  if (
    urlLower.includes('product') &&
    !urlLower.includes('product_cat') &&
    !urlLower.includes('product-category')
  ) {
    return 'products';
  }

  // Collections / Categories
  if (
    urlLower.includes('collection') ||
    urlLower.includes('category') ||
    urlLower.includes('product_cat') ||
    urlLower.includes('product-category') ||
    urlLower.includes('taxonomies-category')
  ) {
    return 'collections';
  }

  // Blogs / Posts / News
  if (
    urlLower.includes('blog') ||
    urlLower.includes('article') ||
    urlLower.includes('post') ||
    urlLower.includes('posts') ||
    urlLower.includes('news')
  ) {
    return 'blogs';
  }

  // Pages
  if (urlLower.includes('page') || urlLower.includes('pages')) {
    return 'pages';
  }

  // Other known sitemap types
  if (
    urlLower.includes('post_tag') ||
    urlLower.includes('tag') ||
    urlLower.includes('author') ||
    urlLower.includes('archive') ||
    urlLower.includes('attachment') ||
    urlLower.includes('image') ||
    urlLower.includes('video')
  ) {
    return 'other';
  }

  return 'other';
}

function createEmptyCounts() {
  return {
    products: 0,
    collections: 0,
    blogs: 0,
    pages: 0,
    other: 0,
  };
}

async function fetchXml(url) {
  const response = await axios.get(url, {
    timeout: 10000,
    headers: REQUEST_HEADERS,
  });

  return response.data;
}

async function findMainSitemap(baseUrl) {
  const candidates = [
    `${baseUrl}/sitemap.xml`,
    `${baseUrl}/sitemap_index.xml`,
    `${baseUrl}/wp-sitemap.xml`,
  ];

  for (const candidate of candidates) {
    try {
      const xml = await fetchXml(candidate);
      return { sitemapUrl: candidate, xml };
    } catch (error) {
      // try next candidate
    }
  }

  return null;
}

export async function POST(request) {
  try {
    const body = await request.json();
    const inputUrl = body?.url;

    if (!inputUrl) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Normalize base URL to site origin
    let baseUrl = inputUrl.trim();
    if (!baseUrl.startsWith('http://') && !baseUrl.startsWith('https://')) {
      baseUrl = `https://${baseUrl}`;
    }

    try {
      baseUrl = new URL(baseUrl).origin;
    } catch (error) {
      return NextResponse.json(
        { error: 'Please enter a valid website URL' },
        { status: 400 }
      );
    }

    // Find main sitemap
    const mainSitemapResult = await findMainSitemap(baseUrl);

    if (!mainSitemapResult) {
      return NextResponse.json(
        {
          error: 'Unable to fetch sitemap',
          message:
            'No supported sitemap file was found. Tried sitemap.xml, sitemap_index.xml, and wp-sitemap.xml.',
        },
        { status: 404 }
      );
    }

    const { sitemapUrl, xml } = mainSitemapResult;

    let parsedSitemap;
    try {
      parsedSitemap = await parseStringPromise(xml);
    } catch (error) {
      return NextResponse.json(
        {
          error: 'Invalid sitemap response',
          message: 'The sitemap file was found, but it could not be parsed as valid XML.',
        },
        { status: 422 }
      );
    }

    const childSitemaps = extractSitemaps(parsedSitemap, baseUrl);
    const platform = detectPlatform(sitemapUrl, childSitemaps);

    // Regular sitemap (not index)
    if (childSitemaps.length === 0) {
      const urls = Array.from(new Set(extractUrls(parsedSitemap, baseUrl).map(normalizeUrl)));

      const counts = createEmptyCounts();
      const detectedType = categorizeSitemap(sitemapUrl);
      const finalType = detectedType === 'other' ? 'pages' : detectedType;

      if (counts[finalType] !== undefined) {
        counts[finalType] = urls.length;
      } else {
        counts.other = urls.length;
      }

      return NextResponse.json({
        success: true,
        platform,
        mainSitemap: sitemapUrl,
        totalSitemaps: 1,
        sitemaps: [
          {
            url: sitemapUrl,
            type: finalType,
            count: urls.length,
            urls,
          },
        ],
        counts,
      });
    }

    // Fetch all child sitemaps first
    const childResults = await Promise.all(
      childSitemaps.map(async (childUrl) => {
        try {
          const childXml = await fetchXml(childUrl);
          const parsedChild = await parseStringPromise(childXml);

          return {
            url: childUrl,
            normalizedSitemapUrl: normalizeSitemapUrl(childUrl),
            type: categorizeSitemap(childUrl),
            urls: extractUrls(parsedChild, baseUrl).map(normalizeUrl),
          };
        } catch (error) {
          return {
            url: childUrl,
            normalizedSitemapUrl: normalizeSitemapUrl(childUrl),
            type: 'error',
            urls: [],
            error: error.message,
          };
        }
      })
    );

    // Aggregate safely after all fetches complete
    const countedUrls = new Set();
    const sitemapMap = new Map();

    for (const result of childResults) {
      if (result.type === 'error') continue;

      const uniqueUrlsForThisSitemap = [];
      for (const normalizedContentUrl of result.urls) {
        if (!countedUrls.has(normalizedContentUrl)) {
          countedUrls.add(normalizedContentUrl);
          uniqueUrlsForThisSitemap.push(normalizedContentUrl);
        }
      }

      const key = result.normalizedSitemapUrl;
      const existing = sitemapMap.get(key);

      if (!existing) {
        sitemapMap.set(key, {
          url: result.url,
          type: result.type,
          count: uniqueUrlsForThisSitemap.length,
          urls: uniqueUrlsForThisSitemap,
        });
      } else {
        const mergedUrls = Array.from(
          new Set([...(existing.urls || []), ...uniqueUrlsForThisSitemap])
        );

        sitemapMap.set(key, {
          ...existing,
          url: pickPreferredUrl(existing.url, result.url),
          type: existing.type === 'other' ? result.type : existing.type,
          count: mergedUrls.length,
          urls: mergedUrls,
        });
      }
    }

    const sitemapDetails = Array.from(sitemapMap.values());

    const counts = createEmptyCounts();
    for (const sitemap of sitemapDetails) {
      if (counts[sitemap.type] !== undefined) {
        counts[sitemap.type] += sitemap.count;
      } else {
        counts.other += sitemap.count;
      }
    }

    return NextResponse.json({
      success: true,
      platform,
      mainSitemap: sitemapUrl,
      totalSitemaps: sitemapDetails.length,
      sitemaps: sitemapDetails,
      counts,
    });
  } catch (error) {
    console.error('Error analyzing sitemap:', error);
    return NextResponse.json(
      {
        error: 'Failed to analyze sitemap',
        message: error.message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Sitemap Explorer API',
    endpoints: {
      'POST /api/sitemap': 'Analyze a website sitemap',
    },
  });
}