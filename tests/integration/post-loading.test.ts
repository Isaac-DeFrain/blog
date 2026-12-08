/**
 * Integration test that verifies all blog posts load correctly including manifest validation,
 * file existence checks, and frontmatter validation.
 */

import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from "vitest";
import { readFileSync, readdirSync, existsSync } from "fs";
import { join, relative } from "path";
import type { BlogManifest } from "../../src/blog/types";
import { parseFrontmatter } from "../../src/utils/frontmatter";
import { createBlogPost } from "../../src/utils/posts";
import { isValidDate } from "../common";

function readBuiltManifest(manifestPath: string): BlogManifest {
  return JSON.parse(readFileSync(manifestPath, "utf-8")) as BlogManifest;
}

function manifestFilenames(manifest: BlogManifest): string[] {
  return manifest.posts.map((post) => post.file);
}

describe("Blog Post Loading Integration Test", () => {
  const srcBlogsDir = join(process.cwd(), "posts");
  const distBlogsDir = join(process.cwd(), "dist", "posts");
  const manifestPath = join(distBlogsDir, "manifest.json");
  const wipDir = join(srcBlogsDir, "wip");

  let originalConsoleError: typeof console.error;
  let originalConsoleWarn: typeof console.warn;

  beforeEach(() => {
    originalConsoleError = console.error;
    originalConsoleWarn = console.warn;
    console.error = vi.fn();
    console.warn = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  });

  beforeAll(() => {
    if (!existsSync(distBlogsDir)) {
      throw new Error(`Dist directory not found: ${distBlogsDir}. Please run 'npm run build' first.`);
    }

    if (!existsSync(manifestPath)) {
      throw new Error(`Manifest file not found: ${manifestPath}. The build may have failed.`);
    }
  });

  describe("Manifest validation", () => {
    it("should have a valid manifest file", () => {
      expect(existsSync(manifestPath)).toBe(true);

      const manifest = readBuiltManifest(manifestPath);

      expect(manifest).toBeDefined();
      expect(manifest.posts).toBeInstanceOf(Array);
    });

    it("should include all source markdown files in manifest", () => {
      const manifest = readBuiltManifest(manifestPath);

      const entries = readdirSync(srcBlogsDir, { withFileTypes: true, recursive: true });
      const sourceFiles = entries
        .filter((entry) => {
          if (!entry.isFile() || !entry.name.endsWith(".md")) {
            return false;
          }

          const relativePath = relative(srcBlogsDir, join(entry.parentPath, entry.name)).replace(/\\/g, "/");
          return relativePath !== "wip" && !relativePath.startsWith("wip/");
        })
        .map((entry) => relative(srcBlogsDir, join(entry.parentPath, entry.name)).replace(/\\/g, "/"))
        .sort();

      const manifestFiles = new Set(manifestFilenames(manifest));

      for (const sourceFile of sourceFiles) {
        expect(manifestFiles.has(sourceFile)).toBe(true);
      }
    });

    it("should match manifest metadata to each post frontmatter", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const entry of manifest.posts) {
        const srcMarkdown = readFileSync(join(srcBlogsDir, entry.file), "utf-8");
        expect(createBlogPost(entry.file, srcMarkdown)).toEqual(entry);
      }
    });

    it("should not list non-existent files in manifest", () => {
      const manifest = readBuiltManifest(manifestPath);

      const entries = readdirSync(srcBlogsDir, { recursive: true, withFileTypes: true });
      const sourceFiles = new Set(
        entries
          .filter((entry) => entry.isFile() && entry.name.endsWith(".md") && entry.parentPath !== wipDir)
          .map((entry) => entry.name),
      );

      for (const manifestFile of manifestFilenames(manifest)) {
        const file = manifestFile.split("/").pop();
        expect(sourceFiles.has(file!)).toBe(true);
      }
    });
  });

  describe("Blog post files", () => {
    it("should have all post files in dist directory", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        expect(existsSync(distFilePath)).toBe(true);
      }
    });

    it("should have all post files in source directory", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const srcFilePath = join(srcBlogsDir, filename);
        expect(existsSync(srcFilePath)).toBe(true);
      }
    });
  });

  describe("Frontmatter validation", () => {
    it("should parse frontmatter for all posts", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        const markdown = readFileSync(distFilePath, "utf-8");
        const frontmatter = parseFrontmatter(markdown);

        expect(frontmatter).toBeDefined();
      }
    });

    it("should have valid date format in frontmatter", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        const markdown = readFileSync(distFilePath, "utf-8");
        const frontmatter = parseFrontmatter(markdown);

        if (frontmatter.date) {
          expect(isValidDate(frontmatter.date)).toBe(true);
        }
      }
    });

    it("should have name in frontmatter (warning if missing)", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        const markdown = readFileSync(distFilePath, "utf-8");
        const frontmatter = parseFrontmatter(markdown);

        if (!frontmatter.name) {
          console.warn(`${filename}: Missing 'name' in frontmatter`);
        }
      }
    });

    it("should have topics in frontmatter (warning if missing)", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        const markdown = readFileSync(distFilePath, "utf-8");
        const frontmatter = parseFrontmatter(markdown);

        if (!frontmatter.topics || frontmatter.topics.length === 0) {
          console.warn(`${filename}: No topics specified in frontmatter`);
        }
      }
    });

    it("should have content after frontmatter", () => {
      const manifest = readBuiltManifest(manifestPath);

      for (const filename of manifestFilenames(manifest)) {
        const distFilePath = join(distBlogsDir, filename);
        const markdown = readFileSync(distFilePath, "utf-8");
        const markdownWithoutFrontmatter = markdown.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, "");

        if (markdownWithoutFrontmatter.trim().length === 0) {
          console.warn(`${filename}: No content found after frontmatter`);
        }
      }
    });
  });
});
