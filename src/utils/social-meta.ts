/**
 * @module utils/social-meta
 *
 * Open Graph and Twitter Card metadata for static HTML pages.
 */

export const DEFAULT_OG_IMAGE_PATH = "assets/favicon.ico";

export const SOCIAL_META_MARKER = "<!-- social-meta -->";

/**
 * Escapes text for safe use inside HTML attribute values.
 */
export function escapeHtmlAttribute(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export type PageSocialMetaOptions = {
  title: string;
  pageUrl: string;
  imageUrl: string;
  type?: "website" | "article";
  siteName?: string;
};

/**
 * Builds Open Graph and Twitter Card meta tags for link previews.
 */
export function buildSocialMetaTags(options: PageSocialMetaOptions): string {
  const { title, pageUrl, imageUrl, type = "website", siteName = "Isaac's Blog" } = options;
  const esc = escapeHtmlAttribute;

  return [
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:url" content="${esc(pageUrl)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${esc(siteName)}" />`,
    `<meta property="og:image" content="${esc(imageUrl)}" />`,
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:image" content="${esc(imageUrl)}" />`,
  ].join("\n    ");
}

/**
 * Resolves a site-relative asset path to an absolute public URL.
 */
export function resolvePublicAssetUrl(siteBaseUrl: string, assetPath: string): string {
  const base = siteBaseUrl.endsWith("/") ? siteBaseUrl : `${siteBaseUrl}/`;
  const path = assetPath.replace(/^\//, "");
  return new URL(path, base).href;
}

/**
 * Resolves a site-relative page path to an absolute public URL.
 */
export function resolvePublicPageUrl(siteBaseUrl: string, pagePath: string): string {
  if (!pagePath) {
    if (siteBaseUrl.endsWith("/")) {
      return siteBaseUrl.slice(0, -1) || siteBaseUrl;
    }
    return siteBaseUrl;
  }

  const base = siteBaseUrl.endsWith("/") ? siteBaseUrl : `${siteBaseUrl}/`;
  return new URL(pagePath.replace(/^\//, ""), base).href;
}

export type ApplyPageSocialMetadataOptions = {
  title: string;
  siteBaseUrl: string;
  pagePath: string;
  imagePath?: string;
  pageType?: "website" | "article";
};

/**
 * Sets document title and injects social preview meta tags into HTML.
 */
export function applyPageSocialMetadata(html: string, options: ApplyPageSocialMetadataOptions): string {
  const imagePath = options.imagePath ?? DEFAULT_OG_IMAGE_PATH;
  const imageUrl = /^https?:\/\//i.test(imagePath) ? imagePath : resolvePublicAssetUrl(options.siteBaseUrl, imagePath);
  const pageUrl = resolvePublicPageUrl(options.siteBaseUrl, options.pagePath);
  const metaBlock = buildSocialMetaTags({
    title: options.title,
    pageUrl,
    imageUrl,
    type: options.pageType ?? (options.pagePath ? "article" : "website"),
  });

  let result = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtmlAttribute(options.title)}</title>`);

  if (result.includes(SOCIAL_META_MARKER)) {
    result = result.replace(SOCIAL_META_MARKER, metaBlock);
  } else {
    result = result.replace("</head>", `    ${metaBlock}\n  </head>`);
  }

  return result;
}
