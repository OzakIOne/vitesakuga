import { describe, expect, it } from "vitest";

import { sanitizeCommentHtml, sanitizeMarkdownHtml } from "./markdown-sanitize";

describe("sanitizeMarkdownHtml", () => {
  it("forces rel and target on external links", () => {
    expect(
      sanitizeMarkdownHtml(
        '<a href="https://example.com" rel="opener" target="_self">x</a>',
      ),
    ).toBe(
      '<a href="https://example.com" rel="noopener noreferrer nofollow" target="_blank">x</a>',
    );
  });

  it("keeps internal links in the same tab with a forced rel", () => {
    expect(sanitizeMarkdownHtml('<a href="/posts/1">x</a>')).toBe(
      '<a href="/posts/1" rel="noopener noreferrer nofollow">x</a>',
    );
  });

  it("treats protocol-relative links as external", () => {
    expect(sanitizeMarkdownHtml('<a href="//evil.example">x</a>')).toBe(
      '<a rel="noopener noreferrer nofollow" target="_blank">x</a>',
    );
  });

  it("treats backslash protocol-relative links as external", () => {
    expect(sanitizeMarkdownHtml('<a href="/\\evil.example">x</a>')).toContain(
      'target="_blank"',
    );
  });

  it("drops javascript: hrefs", () => {
    expect(sanitizeMarkdownHtml('<a href="javascript:alert(1)">x</a>')).toBe(
      '<a rel="noopener noreferrer nofollow" target="_blank">x</a>',
    );
  });

  it("keeps https images", () => {
    expect(
      sanitizeMarkdownHtml('<img src="https://cdn.example/a.png" alt="a" />'),
    ).toBe('<img src="https://cdn.example/a.png" alt="a" />');
  });

  it("strips non-https image sources", () => {
    expect(
      sanitizeMarkdownHtml(
        '<img src="http://tracker.example/p.gif" /><img src="data:image/png;base64,AA==" /><img src="//tracker.example/p.gif" />',
      ),
    ).toBe("<img /><img /><img />");
  });
});

describe("sanitizeCommentHtml", () => {
  it("suppresses images and headings", () => {
    expect(
      sanitizeCommentHtml(
        '<h1>t</h1><p>hi <img src="https://cdn.example/a.png" /></p>',
      ),
    ).toBe("t<p>hi </p>");
  });

  it("forces rel on comment links", () => {
    expect(sanitizeCommentHtml('<a href="https://example.com">x</a>')).toBe(
      '<a href="https://example.com" rel="noopener noreferrer nofollow" target="_blank">x</a>',
    );
  });
});
