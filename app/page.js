'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Package,
  Layers,
  FileText,
  BookOpen,
  Loader2,
  Search,
  ExternalLink,
  AlertCircle,
  FolderTree,
} from 'lucide-react';

// Normalize content URLs: remove query params & locale prefix
const normalizeUrl = (url) => {
  try {
    const u = new URL(url);
    u.search = '';
    u.pathname = u.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?\//i, '/');
    return u.toString();
  } catch {
    return url;
  }
};

// Normalize sitemap URLs for duplicate checking
const normalizeSitemapUrl = (url) => {
  try {
    const u = new URL(url);
    u.search = '';
    u.pathname = u.pathname.replace(/^\/[a-z]{2}(?:-[a-z]{2})?\//i, '/');
    return u.toString();
  } catch {
    return url;
  }
};

const getStatConfig = (platform = 'shopify') => {
  if (platform === 'wordpress') {
    return {
      products: {
        title: 'Products',
        icon: Package,
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
      },
      collections: {
        title: 'Collections / Categories',
        icon: Layers,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
      },
      blogs: {
        title: 'Blogs / Posts / News',
        icon: BookOpen,
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
      },
      pages: {
        title: 'Pages',
        icon: FileText,
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
      },
      other: {
        title: 'Other',
        icon: FolderTree,
        color: 'text-slate-600',
        bgColor: 'bg-slate-100',
      },
    };
  }

  // Shopify default labels
  return {
    products: {
      title: 'Products',
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    collections: {
      title: 'Collections',
      icon: Layers,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    blogs: {
      title: 'Blogs',
      icon: BookOpen,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    pages: {
      title: 'Pages',
      icon: FileText,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
    other: {
      title: 'Other',
      icon: FolderTree,
      color: 'text-slate-600',
      bgColor: 'bg-slate-100',
    },
  };
};

const getBadgeLabel = (type, platform = 'shopify') => {
  if (platform === 'wordpress') {
    if (type === 'collections') return 'collections / categories';
    if (type === 'blogs') return 'blogs / posts / news';
  }

  if (platform === 'shopify') {
    if (type === 'collections') return 'collections';
    if (type === 'blogs') return 'blogs';
  }

  return type;
};

const getStatsGridClass = (count) => {
  if (count === 1) return 'grid grid-cols-1 max-w-sm mx-auto';
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto';
  if (count === 3) return 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 max-w-5xl mx-auto';
  if (count === 4) return 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4';
  return 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5';
};

const App = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const handleAnalyze = async () => {
    if (!url.trim()) {
      setError('Please enter a website URL');
      return;
    }

    setLoading(true);
    setError(null);
    setResults(null);

    try {
      const response = await fetch('/api/sitemap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ url: url.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Failed to analyze sitemap');
        return;
      }

      setResults(data);
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleAnalyze();
    }
  };

  const uniqueSitemaps = results?.sitemaps
    ? Object.values(
        results.sitemaps.reduce((acc, sitemap) => {
          const normalizedKey = normalizeSitemapUrl(sitemap.url);

          const uniqueCount = sitemap.urls
            ? Array.from(new Set(sitemap.urls.map(normalizeUrl))).length
            : (sitemap.count || 0);

          const existing = acc[normalizedKey];

          if (
            !existing ||
            uniqueCount > existing.count ||
            (uniqueCount === existing.count && sitemap.url.length < existing.originalUrl.length)
          ) {
            acc[normalizedKey] = {
              ...sitemap,
              displayUrl: normalizedKey,
              originalUrl: sitemap.url,
              count: uniqueCount,
            };
          }

          return acc;
        }, {})
      )
    : [];

  const exportToJSON = () => {
    if (!results) return;

    const exportData = {
      ...results,
      totalSitemaps: uniqueSitemaps.length,
      sitemaps: uniqueSitemaps,
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const blobUrl = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'sitemap-report.json';
    link.click();
    URL.revokeObjectURL(blobUrl);
  };

  const exportToCSV = () => {
    if (!results) return;

    const platform = results?.platform || 'shopify';

    let csv = 'Type,Count\n';
    csv += `Products,${results.counts.products}\n`;
    csv += `${platform === 'wordpress' ? 'Collections / Categories' : 'Collections'},${results.counts.collections}\n`;
    csv += `${platform === 'wordpress' ? 'Blogs / Posts / News' : 'Blogs'},${results.counts.blogs}\n`;
    csv += `Pages,${results.counts.pages}\n`;
    csv += `Other,${results.counts.other}\n`;
    csv += '\nSitemap URL,Type,URL Count\n';

    uniqueSitemaps.forEach((sitemap) => {
      csv += `"${sitemap.displayUrl}",${getBadgeLabel(sitemap.type, platform)},${sitemap.count}\n`;
    });

    const dataBlob = new Blob([csv], { type: 'text/csv' });
    const blobUrl = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = 'sitemap-report.csv';
    link.click();
    URL.revokeObjectURL(blobUrl);
  };

  const statConfig = getStatConfig(results?.platform);

  const stats = Object.entries(results?.counts || {})
    .map(([key, count]) => {
      const config = statConfig[key];
      if (!config) return null;

      return {
        key,
        count: count || 0,
        ...config,
      };
    })
    .filter((stat) => stat && stat.count > 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center mb-4">
            <Search className="w-12 h-12 text-primary" />
          </div>

          <h1 class="Polaris-Heading text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary to-indigo-600 mb-2">
            Sitemap Explorer
          </h1>

         <p class="Polaris-TextStyle text-sm md:text-base text-slate-700 mt-1 mx-auto">Discover, analyze, and manage your Shopify store’s sitemap in one place <span class="Polaris-TextStyle--variationStrong text-indigo-600 font-semibold">quickly generate clear, actionable reports</span>.</p>
        </div>

        {/* Input Section */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle>Enter Website URL</CardTitle>
            <CardDescription>
              Enter any website URL to analyze its sitemap structure
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                type="text"
                placeholder="https://www.example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={handleKeyDown}
                className="text-lg"
                disabled={loading}
              />
              <Button
                onClick={handleAnalyze}
                disabled={loading}
                size="lg"
                className="px-8"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  'Generate Report'
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-8">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Results */}
        {results && (
          <div className="space-y-8">
            {/* Dynamic Stats Cards */}
            {stats.length > 0 && (
              <div className={`${getStatsGridClass(stats.length)} gap-6`}>
                {stats.map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <Card
                      key={stat.key}
                      className="shadow-md hover:shadow-xl transition-all duration-300 border-0 bg-white"
                    >
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-muted-foreground">
                              {stat.title}
                            </p>
                            <h3 className="text-4xl font-bold text-slate-900 mt-2">
                              {stat.count.toLocaleString()}
                            </h3>
                          </div>
                          <div className={`${stat.bgColor} p-3 rounded-xl shrink-0`}>
                            <Icon className={`w-8 h-8 ${stat.color}`} />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Export Buttons */}
            <div className="flex gap-3 justify-end">
              <Button onClick={exportToJSON} variant="outline">
                Export as JSON
              </Button>
              <Button onClick={exportToCSV} variant="outline">
                Export as CSV
              </Button>
            </div>

            {/* Sitemap Details Table */}
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Sitemap Details</CardTitle>
                <CardDescription>
                  Total Sitemaps Found: {uniqueSitemaps.length}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Sitemap URL</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">URL Count</TableHead>
                        <TableHead className="w-[50px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {uniqueSitemaps.map((sitemap, index) => (
                        <TableRow key={sitemap.displayUrl || index}>
                          <TableCell className="font-mono text-sm max-w-md truncate">
                            {sitemap.displayUrl}
                          </TableCell>
                          <TableCell>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
                              {getBadgeLabel(sitemap.type, results?.platform)}
                            </span>
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            {(sitemap.count || 0).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <a
                              href={sitemap.originalUrl || sitemap.displayUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:text-primary/80"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Empty State */}
        {!results && !error && !loading && (
          <Card className="shadow-lg">
            <CardContent className="pt-12 pb-12 text-center">
              <Search className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-900 mb-2">
                Ready to Explore
              </h3>
              <p className="text-muted-foreground">
                Enter a website URL above to start analyzing its sitemap structure
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default App;