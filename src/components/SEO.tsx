import { Helmet } from 'react-helmet-async';

/**
 * Per-page head tags. The site's canonical host is https://www.afaqalilm.com (the bare domain 308s there).
 * - canonical / og:url are always www + path, without query or hash, so every page has one URL.
 * - index.html carries the same tags with data-rh="true", so Helmet replaces them instead of adding
 *   a second canonical/description next to the static ones.
 * - Site-wide structured data (WebSite + EducationalOrganization) lives in index.html only.
 */

export const SITE_URL = 'https://www.afaqalilm.com';
export const SITE_NAME = 'آفاق العلم';
const DEFAULT_IMAGE = `${SITE_URL}/brand/afaq/og-image.jpg`;

interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  /** Path ("/labs") or full URL; defaults to the current path. */
  canonicalUrl?: string;
  ogImage?: string;
  type?: string;
  /** Keep the page out of search results (sign-in, personal dashboards). */
  noindex?: boolean;
}

const absolute = (u: string) => (u.startsWith('http') ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

export const SEO = ({
  title,
  description,
  keywords = 'آفاق العلم, افاق العلم, منصة آفاق العلم, منصة تعليمية أردنية, المنهاج الأردني',
  canonicalUrl,
  ogImage = DEFAULT_IMAGE,
  type = 'website',
  noindex = false,
}: SEOProps) => {
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const url = absolute(canonicalUrl ?? path).replace(/[?#].*$/, '');
  const image = absolute(ogImage);

  return (
    <Helmet>
      <html lang="ar" dir="rtl" />
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta
        name="robots"
        content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}
      />
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="ar_JO" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
    </Helmet>
  );
};
