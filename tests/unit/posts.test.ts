import { describe, it, expect } from "vitest";
import { createBlogPost, sortPostsByDateDescending } from "../../src/utils/posts";
import { createMockMarkdown } from "../helpers/mocks";

describe("createBlogPost", () => {
  it("should parse frontmatter into blog post metadata", () => {
    const markdown = createMockMarkdown({
      name: "Example",
      date: "2024-03-01",
      topics: ["zk", "circuits"],
    });

    expect(createBlogPost("zk/example.md", markdown)).toEqual({
      id: "zk/example",
      file: "zk/example.md",
      name: "Example",
      date: "2024-03-01",
      topics: ["zk", "circuits"],
    });
  });

  it("should apply defaults when frontmatter is missing", () => {
    expect(createBlogPost("post.md", "# Hi")).toEqual({
      id: "post",
      file: "post.md",
      name: "Untitled",
      date: "1970-01-01",
      topics: [],
    });
  });
});

describe("sortPostsByDateDescending", () => {
  it("should order newest posts first", () => {
    const sorted = sortPostsByDateDescending([
      createBlogPost("a.md", createMockMarkdown({ date: "2024-01-01" })),
      createBlogPost("b.md", createMockMarkdown({ date: "2024-01-20" })),
      createBlogPost("c.md", createMockMarkdown({ date: "2024-01-10" })),
    ]);

    expect(sorted.map((post) => post.file)).toEqual(["b.md", "c.md", "a.md"]);
  });
});
