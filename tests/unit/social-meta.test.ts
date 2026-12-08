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
    expect(resolvePublicAssetUrl(siteBaseUrl, "assets/profile.jpg")).toBe(
      "https://blog.example.com/assets/profile.jpg",
    );
    expect(resolvePublicPageUrl(siteBaseUrl, "lean/church-numerals")).toBe(
      "https://blog.example.com/lean/church-numerals",
    );
    expect(resolvePublicPageUrl(siteBaseUrl, "")).toBe("https://blog.example.com");
  });

  it("should build escaped social meta tags with image type", () => {
    const tags = buildSocialMetaTags({
      title: `FOO & <bar>`,
      pageUrl: "https://blog.example.com/lean/foo",
      imageUrl: "https://blog.example.com/assets/profile.jpg",
      type: "article",
    });

    expect(tags).toContain('property="og:title" content="FOO &amp; &lt;bar&gt;"');
    expect(tags).toContain('property="og:image" content="https://blog.example.com/assets/profile.jpg"');
    expect(tags).toContain('property="og:image:type" content="image/jpeg"');
    expect(tags).toContain('name="twitter:card" content="summary"');
  });

  it("should apply document title and separate social title to HTML", () => {
    const html = applyPageSocialMetadata(INDEX_HTML, {
      title: "Isaac's Blog | Sample",
      socialTitle: "Sample",
      siteBaseUrl,
      pagePath: "zk/sample",
      pageType: "article",
    });

    expect(html).toContain("<title>Isaac's Blog | Sample</title>");
    expect(html).toContain('property="og:title" content="Sample"');
    expect(html).toContain('property="og:url" content="https://blog.example.com/zk/sample"');
    expect(html).toContain('property="og:image" content="https://blog.example.com/assets/profile.jpg"');
    expect(html).not.toContain(SOCIAL_META_MARKER);
  });
});
