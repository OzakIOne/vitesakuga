import sanitizeHtml from "sanitize-html";

const EXTERNAL_LINK_REL = "noopener noreferrer nofollow";

const INTERNAL_PATH_PATTERN = /^\/(?![/\\])/;

const commentTags = [
  "p",
  "br",
  "strong",
  "em",
  "del",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
];

const markdownSanitizeOptions: sanitizeHtml.IOptions = {
  allowProtocolRelative: false,
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ["href", "name", "target", "rel"],
    code: ["class"],
    img: ["src", "alt", "title", "width", "height"],
  },
  allowedSchemesByTag: { img: ["https"] },
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "h1",
    "h2",
    "h3",
    "h4",
    "img",
    "del",
    "pre",
    "code",
  ],
  transformTags: {
    a: (tagName, attribs) => {
      const href = attribs["href"] ?? "";
      if (INTERNAL_PATH_PATTERN.test(href)) {
        return { attribs: { href, rel: EXTERNAL_LINK_REL }, tagName };
      }
      return {
        attribs: { href, rel: EXTERNAL_LINK_REL, target: "_blank" },
        tagName,
      };
    },
  },
};

export const sanitizeMarkdownHtml = (html: string): string =>
  sanitizeHtml(html, markdownSanitizeOptions);

export const sanitizeCommentHtml = (html: string): string =>
  sanitizeHtml(html, { ...markdownSanitizeOptions, allowedTags: commentTags });
