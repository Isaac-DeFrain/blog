/**
 * @module utils/social-meta
 *
 * Open Graph and Twitter Card metadata for static HTML pages.
 */

export const DEFAULT_OG_IMAGE_PATH = "assets/profile.jpg";

export const SOCIAL_META_MARKER = "<!-- social-meta -->";

/**
 * Escapes text for safe use inside HTML attribute values.
 */
export function escapeHtmlAttribute(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Infers MIME type for og:image:type from a URL or path.
 */
export function inferImageMimeType(imagePath: string): string | undefined {
  const path = imagePath.split("?")[0].toLowerCase();
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) {
    return "image/jpeg";
  }
  if (path.endsWith(".png")) {
    return "image/png";
  }
  if (path.endsWith(".gif")) {
    return "image/gif";
  }
  if (path.endsWith(".webp")) {
    return "image/webp";
  }
  if (path.endsWith(".svg")) {
    return "image/svg+xml";
  }
  if (path.endsWith(".ico")) {
    return "image/x-icon";
  }

  return undefined;
}

export type PageSocialMetaOptions = {
  title: string;
  pageUrl: string;
  imageUrl: string;
  imageMimeType?: string;
  type?: "website" | "article";
  siteName?: string;
};

/**
 * Builds Open Graph and Twitter Card meta tags for link previews.
 */
export function buildSocialMetaTags(options: PageSocialMetaOptions): string {
  const { title, pageUrl, imageUrl, type = "website", siteName = "Isaac's Blog" } = options;
  const esc = escapeHtmlAttribute;
  const imageMimeType = options.imageMimeType ?? inferImageMimeType(imageUrl);

  const tags = [
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:url" content="${esc(pageUrl)}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="${esc(siteName)}" />`,
    `<meta property="og:image" content="${esc(imageUrl)}" />`,
  ];

  if (imageMimeType) {
    tags.push(`<meta property="og:image:type" content="${esc(imageMimeType)}" />`);
  }

  tags.push(
    `<meta name="twitter:card" content="summary" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:image" content="${esc(imageUrl)}" />`,
  );

  return tags.join("\n    ");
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
  /** Full document title for the browser tab */
  title: string;
  /** Title for og:title and twitter:title; defaults to title */
  socialTitle?: string;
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
  const imageMimeType = inferImageMimeType(imagePath);
  const pageUrl = resolvePublicPageUrl(options.siteBaseUrl, options.pagePath);
  const socialTitle = options.socialTitle ?? options.title;
  const metaBlock = buildSocialMetaTags({
    title: socialTitle,
    pageUrl,
    imageUrl,
    imageMimeType,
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
