/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, readdirSync, existsSync, statSync, Dirent } from "fs";
import { dirname, join, relative } from "path";
import { resolveBuildBasePath, basePathScript, getPathSegmentsToKeepFromBasePath } from "./src/utils/paths";
import { parseFrontmatter } from "./src/utils/frontmatter";
import { applyPageSocialMetadata, escapeHtmlAttribute } from "./src/utils/social-meta";

const MARKDOWN_EXTENSION = /\.md$/;
const DEFAULT_PAGE_TITLE = "Isaac's Blog";

// Directories
const DIST_DIR = "dist";
const POSTS_DIR = "posts";
const WIP_POSTS_DIR = "wip";
const CNAME_FILE = "CNAME";

const buildBasePath = resolveBuildBasePath({
  cnameExists: existsSync(CNAME_FILE),
  githubRepository: process.env.GITHUB_REPOSITORY,
  override: process.env.VITE_BASE_PATH,
});
const pathSegmentsToKeep = getPathSegmentsToKeepFromBasePath(buildBasePath);

if (process.env.VITE_BASE_PATH) {
  console.log(`Resolved base path: ${buildBasePath} (VITE_BASE_PATH override)`);
} else if (existsSync(CNAME_FILE)) {
  console.log(`Resolved base path: ${buildBasePath} (custom domain via CNAME)`);
} else if (process.env.GITHUB_REPOSITORY) {
  console.log(`Resolved base path: ${buildBasePath} (project Pages)`);
} else {
  console.log(`Resolved base path: ${buildBasePath}`);
}

export type Process404HtmlOptions = {
  basePath: string;
  pathSegmentsToKeep: number;
};

/**
 * Recursively copies a directory and its contents
 *
 * @param src - Source directory path
 * @param dest - Destination directory path
 */
export function copyDir(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = join(src, entry.name);
    const destPath = join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Resolves the public site base URL used in sitemap and robots.txt.
 *
 * @param options - CNAME, repository, and deployment base path
 * @returns Absolute site base URL with trailing slash, or null if unknown
 */
export function resolvePublicSiteBaseUrl(options: {
  basePath: string;
  cnameContent?: string;
  githubRepository?: string;
}): string | null {
  const { basePath, cnameContent, githubRepository } = options;
  if (cnameContent?.trim()) {
    return `https://${cnameContent.trim()}${basePath === "/" ? "/" : basePath}`;
  }

  if (githubRepository) {
    const [owner, repo] = githubRepository.split("/");
    if (owner && repo) {
      return `https://${owner}.github.io/${repo}/`;
    }
  }

  return null;
}

/**
 * Writes one HTML file per post so GitHub Pages returns HTTP 200 for post URLs.
 *
 * @param distDir - Vite output directory containing built index.html
 * @param postsDir - Source posts directory
 * @param files - Manifest file list (e.g. zk/post.md)
 * @returns Post IDs written (without .md extension)
 */
export function generatePostPages(
  distDir: string,
  postsDir: string,
  files: string[],
  siteBaseUrl: string | null,
): string[] {
  const indexPath = join(distDir, "index.html");
  if (!existsSync(indexPath)) {
    console.warn("Skipping post pages: dist/index.html not found");
    return [];
  }

  const indexHtml = readFileSync(indexPath, "utf-8");
  const postIds: string[] = [];

  for (const filename of files) {
    const postId = filename.replace(MARKDOWN_EXTENSION, "");
    const markdownPath = join(postsDir, filename);
    let postName = "Untitled";
    let previewImage: string | undefined;

    try {
      const markdown = readFileSync(markdownPath, "utf-8");
      const frontmatter = parseFrontmatter(markdown);
      postName = frontmatter.name ?? postName;
      previewImage = frontmatter.image;
    } catch (error) {
      console.warn(`Failed to read frontmatter for ${filename}:`, error);
    }

    const title = `${DEFAULT_PAGE_TITLE} | ${postName}`;
    const html = siteBaseUrl
      ? applyPageSocialMetadata(indexHtml, {
          title,
          socialTitle: postName,
          siteBaseUrl,
          pagePath: postId,
          imagePath: previewImage,
          pageType: "article",
        })
      : indexHtml.replace(`<title>${DEFAULT_PAGE_TITLE}</title>`, `<title>${escapeHtmlAttribute(title)}</title>`);
    const outputPath = join(distDir, `${postId}.html`);
    const directoryIndexPath = join(distDir, postId, "index.html");

    mkdirSync(dirname(outputPath), { recursive: true });
    writeFileSync(outputPath, html);
    mkdirSync(dirname(directoryIndexPath), { recursive: true });
    writeFileSync(directoryIndexPath, html);
    postIds.push(postId);
  }

  return postIds;
}

const NOJEKYLL_FILE = ".nojekyll";

/**
 * Copies `.nojekyll` into dist so GitHub Pages publishes static files without Jekyll processing.
 */
export function copyNojekyllToDist(distDir: string, projectRoot: string): void {
  const src = join(projectRoot, NOJEKYLL_FILE);
  const dest = join(distDir, NOJEKYLL_FILE);

  if (existsSync(src)) {
    copyFileSync(src, dest);
  } else {
    writeFileSync(dest, "");
  }
}

/**
 * Injects social preview metadata into the built home page.
 */
export function enrichHomePage(distDir: string, siteBaseUrl: string): void {
  const indexPath = join(distDir, "index.html");
  const indexHtml = readFileSync(indexPath, "utf-8");
  writeFileSync(
    indexPath,
    applyPageSocialMetadata(indexHtml, {
      title: DEFAULT_PAGE_TITLE,
      siteBaseUrl,
      pagePath: "",
      pageType: "website",
    }),
  );
}

/**
 * Writes sitemap.xml and robots.txt for search engine discovery.
 *
 * @param distDir - Vite output directory
 * @param siteBaseUrl - Absolute site base URL with trailing slash
 * @param postIds - Published post IDs (URL path segments after base)
 */
export function generateSitemap(distDir: string, siteBaseUrl: string, postIds: string[]): void {
  const base = siteBaseUrl.endsWith("/") ? siteBaseUrl : `${siteBaseUrl}/`;
  const urls = [base, ...postIds.map((id) => `${base}${id}`)];
  const urlEntries = urls.map((loc) => `  <url>\n    <loc>${escapeHtmlAttribute(loc)}</loc>\n  </url>`).join("\n");

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\n\nSitemap: ${base}sitemap.xml\n`;

  writeFileSync(join(distDir, "sitemap.xml"), sitemap);
  writeFileSync(join(distDir, "robots.txt"), robots);
}

/**
 * Processes 404.html to inject compile-time base path for GitHub Pages SPA fallback routing
 *
 * Used when no static HTML exists for a URL (typos, old links). Published posts are
 * served from pre-generated post HTML files instead.
 *
 * - Injects fixed base path right after opening <head> tag
 * - Sets static `pathSegmentsToKeep` in the redirect script
 *
 * @param src404 - Path to source 404.html file
 * @param dist404 - Path to destination 404.html file
 * @param options - Resolved base path and path segment count
 */
export function process404Html(src404: string, dist404: string, options: Process404HtmlOptions): void {
  let html = readFileSync(src404, "utf-8");
  html = html.replace("<head>", `<head>${basePathScript(options.basePath)}`);
  html = html.replace(/var pathSegmentsToKeep = \d+;/, `var pathSegmentsToKeep = ${options.pathSegmentsToKeep};`);

  writeFileSync(dist404, html);
}

/**
 * Generates a manifest file listing all markdown files found recursively in the posts directory.
 * Uses relative paths from postsDir (e.g. "zk/post.md") so nested posts load correctly.
 *
 * By default, returns existing manifest if present. Excludes markdown files from the
 * specified `excludeDir` if provided.
 *
 * @param postsDir - The directory to recursively search for markdown files
 * @param excludeDir - Optional directory name to exclude from the manifest (e.g. "wip")
 * @param forceRegenerate - If true, always scan and write manifest (used by build)
 * @returns The manifest object with sorted files array, or null if generation failed
 */
export function generateBlogManifest(
  postsDir: string,
  excludeDir?: string,
  forceRegenerate?: boolean,
): { files: string[] } | null {
  const manifestPath = join(postsDir, "manifest.json");

  if (!forceRegenerate && existsSync(manifestPath)) {
    try {
      const validJson = JSON.parse(readFileSync(manifestPath, "utf-8"));
      return validJson;
    } catch (error) {
      console.warn("Failed to parse manifest, regenerating:", error);
    }
  }

  try {
    const isIncluded = (entry: Dirent) => {
      if (!entry.isFile() || !entry.name.endsWith(".md")) {
        return false;
      }

      const relativePath = relative(postsDir, join(entry.parentPath, entry.name)).replace(/\\/g, "/");
      if (excludeDir && (relativePath === excludeDir || relativePath.startsWith(`${excludeDir}/`))) {
        return false;
      }

      return true;
    };
    const entries = readdirSync(postsDir, { withFileTypes: true, recursive: true });
    const posts = entries
      .filter(isIncluded)
      .map((entry) => relative(postsDir, join(entry.parentPath, entry.name)).replace(/\\/g, "/"))
      .sort();
    const manifest = { files: posts };

    writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
    return manifest;
  } catch (error) {
    console.warn("Failed to generate blog manifest:", error);
    return null;
  }
}

export default defineConfig({
  base: buildBasePath,
  build: {
    chunkSizeWarningLimit: 1500, // 1.5 MB
  },
  test: {
    globals: true,
    environment: "happy-dom",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["node_modules/", "dist/", "tests/", "**/*.config.ts", "**/*.d.ts", "posts/**"],
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 80,
        statements: 80,
      },
    },
  },
  plugins: [
    //
    // Development plugins
    //
    {
      name: "serve-posts",
      /**
       * Serve posts during development
       */
      configureServer(server) {
        return () => {
          server.middlewares.use((req, res, next) => {
            const url = req.url || "";

            // Check if this is a request for a post file
            if (url.startsWith("/posts/")) {
              const filePath = join(process.cwd(), url);

              try {
                const stats = statSync(filePath);
                if (stats.isFile()) {
                  const content = readFileSync(filePath);

                  // Set appropriate content type
                  if (url.endsWith(".json")) {
                    res.setHeader("Content-Type", "application/json");
                  } else if (url.endsWith(".md")) {
                    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
                  }

                  res.end(content);
                  return;
                }
              } catch (error) {
                // File doesn't exist, return 404
                res.statusCode = 404;
                res.end("Not Found");
                return;
              }
            }

            next();
          });
        };
      },
    },
    {
      name: "spa-fallback",
      /**
       * Serve index.html for all routes (SPA routing)
       */
      configureServer(server) {
        return () => {
          server.middlewares.use((req, res, next) => {
            const url = req.url || "";

            // Vite handles these
            if (
              url.startsWith("/src/") ||
              url.startsWith("/styling/") ||
              url.startsWith("/assets/") ||
              url.startsWith("/node_modules/") ||
              url.startsWith("/posts/") ||
              (url.includes(".") && !url.endsWith(".html"))
            ) {
              return next();
            }

            // For all other routes, serve index.html
            const indexHtml = readFileSync(join(process.cwd(), "index.html"), "utf-8");
            res.setHeader("Content-Type", "text/html");
            res.end(indexHtml);
          });
        };
      },
    },
    //
    // GitHub Pages Production plugins
    //
    /**
     * Inject compile-time base path so client code uses the resolved deployment URL shape
     */
    {
      name: "inject-base-path",
      apply: "build",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          return html.replace("<head>", `<head>${basePathScript(buildBasePath)}`);
        },
      },
    },
    /**
     * Copy blog post files to dist directory
     */
    {
      name: "copy-posts",
      apply: "build",
      closeBundle() {
        const srcBlogsDir = join(process.cwd(), POSTS_DIR);
        const distBlogsDir = join(process.cwd(), DIST_DIR, POSTS_DIR);

        try {
          copyDir(srcBlogsDir, distBlogsDir);
        } catch (error) {
          console.warn("Failed to copy blog files:", error);
        }
      },
    },
    /**
     * Generate manifest file and write to dist directory
     */
    {
      name: "generate-blog-manifest",
      apply: "build",
      buildStart() {
        generateBlogManifest(join(process.cwd(), POSTS_DIR), WIP_POSTS_DIR, true);
      },
      closeBundle() {
        const srcPostsDir = join(process.cwd(), POSTS_DIR);
        const manifest = generateBlogManifest(srcPostsDir, WIP_POSTS_DIR, true);

        if (manifest) {
          const distDir = join(process.cwd(), DIST_DIR);
          const distPostsDir = join(distDir, POSTS_DIR);
          const manifestPath = join(distPostsDir, "manifest.json");

          mkdirSync(distPostsDir, { recursive: true });
          writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

          const cnamePath = join(process.cwd(), CNAME_FILE);
          const cnameContent = existsSync(cnamePath) ? readFileSync(cnamePath, "utf-8") : undefined;
          const siteBaseUrl = resolvePublicSiteBaseUrl({
            basePath: buildBasePath,
            cnameContent,
            githubRepository: process.env.GITHUB_REPOSITORY,
          });

          const postIds = generatePostPages(distDir, srcPostsDir, manifest.files, siteBaseUrl);

          if (siteBaseUrl) {
            enrichHomePage(distDir, siteBaseUrl);
            generateSitemap(distDir, siteBaseUrl, postIds);
          } else {
            console.warn("Skipping sitemap and social meta: set CNAME or GITHUB_REPOSITORY to resolve public site URL");
          }

          copyNojekyllToDist(distDir, process.cwd());
        }
      },
    },
    /**
     * Process 404.html for GitHub Pages SPA fallback routing (unknown URLs only)
     */
    {
      name: "process-404",
      apply: "build",
      closeBundle() {
        const src404 = join(process.cwd(), "404.html");
        const dist404 = join(process.cwd(), DIST_DIR, "404.html");

        try {
          process404Html(src404, dist404, { basePath: buildBasePath, pathSegmentsToKeep });
        } catch (error) {
          console.warn("Failed to process 404.html:", error);
        }
      },
    },
    /**
     * Copy CNAME file for custom domain persistence on GitHub Pages
     */
    {
      name: "copy-cname",
      apply: "build",
      closeBundle() {
        const srcCname = join(process.cwd(), CNAME_FILE);
        const distCname = join(process.cwd(), DIST_DIR, CNAME_FILE);

        try {
          if (existsSync(srcCname)) {
            copyFileSync(srcCname, distCname);
          }
        } catch (error) {
          console.warn("Failed to copy CNAME file:", error);
        }
      },
    },
  ],
});
