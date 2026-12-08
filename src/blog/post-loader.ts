/**
 * @module blog/post-loader
 *
 * Handles loading blog posts from the server, including manifest fetching.
 */

import type { BlogPost, BlogManifest } from "./types";
import { ManifestLoadError, PostLoadError } from "../utils/errors";
import { sortPostsByDateDescending } from "../utils/posts";
import { HOME_PAGE_FILE } from "./constants";

/**
 * Loads and parses blog posts from the server.
 */
export class PostLoader {
  /**
   * Loads the blog post list from manifest.json metadata.
   *
   * Fetches the manifest and returns posts sorted by date (newest first).
   *
   * @param basePath - The base path for the application
   * @returns Promise that resolves with sorted array of blog posts
   * @throws ManifestLoadError if manifest fails to load
   */
  async loadBlogList(basePath: string): Promise<BlogPost[]> {
    try {
      const manifestResponse = await fetch(`${basePath}posts/manifest.json`);

      if (!manifestResponse.ok) {
        throw new ManifestLoadError();
      }

      const manifest = (await manifestResponse.json()) as BlogManifest;
      if (!Array.isArray(manifest.posts)) {
        throw new ManifestLoadError("Invalid manifest format");
      }

      return sortPostsByDateDescending(manifest.posts);
    } catch (error) {
      if (error instanceof ManifestLoadError) {
        throw error;
      }

      throw new ManifestLoadError("Failed to load blog posts", { originalError: error });
    }
  }

  /**
   * Loads the home page markdown content.
   *
   * @param basePath - The base path for the application
   * @returns Promise that resolves with the markdown content
   * @throws PostLoadError if the home page fails to load
   */
  async loadHomePageContent(basePath: string): Promise<string> {
    try {
      const response = await fetch(`${basePath}${HOME_PAGE_FILE}`);
      if (!response.ok) {
        throw new PostLoadError("Failed to load home page", { filename: HOME_PAGE_FILE, status: response.status });
      }

      return await response.text();
    } catch (error) {
      if (error instanceof PostLoadError) {
        throw error;
      }

      throw new PostLoadError("Failed to load home page content", { filename: HOME_PAGE_FILE, originalError: error });
    }
  }

  /**
   * Loads the full markdown content of a blog post.
   *
   * @param basePath - The base path for the application
   * @param filename - The markdown filename
   * @returns Promise that resolves with the markdown content
   * @throws PostLoadError if post fails to load
   */
  async loadPostContent(basePath: string, filename: string): Promise<string> {
    try {
      const response = await fetch(`${basePath}posts/${filename}`);
      if (!response.ok) {
        throw new PostLoadError("Failed to load blog post", { filename, status: response.status });
      }

      return await response.text();
    } catch (error) {
      if (error instanceof PostLoadError) {
        throw error;
      }

      throw new PostLoadError("Failed to load blog post content", { filename, originalError: error });
    }
  }
}
