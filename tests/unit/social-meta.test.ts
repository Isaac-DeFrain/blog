import { describe, it, expect } from "vitest";
import {
  applyPageSocialMetadata,
  buildSocialMetaTags,
  resolvePublicAssetUrl,
  resolvePublicPageUrl,
  SOCIAL_META_MARKER,
} from "../../src/utils/social-meta";

const INDEX_HTML = `<!doctype html>
<html>
<head>
  <meta charset="UTF-8" />
  ${SOCIAL_META_MARKER}
  <title>Isaac's Blog</title>
</head>
<body></body>
</html>`;

describe("social-meta", () => {
  const siteBaseUrl = "https://blog.example.com/";

  it("should resolve public asset and page URLs", () => {
    expect(resolvePublicAssetUrl(siteBaseUrl, "assets/favicon.ico")).toBe(
      "https://blog.example.com/assets/favicon.ico",
    );
    expect(resolvePublicPageUrl(siteBaseUrl, "lean/church-numerals")).toBe(
      "https://blog.example.com/lean/church-numerals",
    );
    expect(resolvePublicPageUrl(siteBaseUrl, "")).toBe("https://blog.example.com");
  });

  it("should build escaped social meta tags", () => {
    const tags = buildSocialMetaTags({
      title: `Isaac's Blog | FOO & <bar>`,
      pageUrl: "https://blog.example.com/lean/foo",
      imageUrl: "https://blog.example.com/assets/favicon.ico",
      type: "article",
    });

    expect(tags).toContain(`property="og:title" content="Isaac's Blog | FOO &amp; &lt;bar&gt;"`);
    expect(tags).toContain('property="og:image" content="https://blog.example.com/assets/favicon.ico"');
    expect(tags).toContain('name="twitter:card" content="summary"');
  });

  it("should apply title and social meta to HTML", () => {
    const html = applyPageSocialMetadata(INDEX_HTML, {
      title: "Isaac's Blog | Sample",
      siteBaseUrl,
      pagePath: "zk/sample",
      pageType: "article",
    });

    expect(html).toContain("<title>Isaac's Blog | Sample</title>");
    expect(html).toContain('property="og:url" content="https://blog.example.com/zk/sample"');
    expect(html).toContain('property="og:image" content="https://blog.example.com/assets/favicon.ico"');
    expect(html).not.toContain(SOCIAL_META_MARKER);
  });
});
