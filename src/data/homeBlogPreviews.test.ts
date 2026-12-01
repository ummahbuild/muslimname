import { describe, expect, it } from "vitest";
import { blogPosts } from "./blogs";
import { homeBlogPreviews } from "./homeBlogPreviews";

describe("home article projection", () => {
  it("preserves the rendered first three articles, their order and two visible tags", () => {
    expect(homeBlogPreviews).toEqual(blogPosts.slice(0, 3).map(({ slug, title, excerpt, tags }) => ({ slug, title, excerpt, tags: tags.slice(0, 2) })));
  });
  it("contains only card fields and stays bounded", () => {
    for (const preview of homeBlogPreviews) expect(Object.keys(preview)).toEqual(["slug", "title", "excerpt", "tags"]);
    expect(new TextEncoder().encode(JSON.stringify(homeBlogPreviews)).length).toBeLessThan(8000);
  });
});
