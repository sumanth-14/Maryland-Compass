import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";

export function cleanHtml(html: string, url: string): { title: string; contentHtml: string } {
  const dom = new JSDOM(html, { url });
  const article = new Readability(dom.window.document).parse();

  if (article) {
    return { title: article.title || url, contentHtml: article.content ?? "" };
  }

  // Readability couldn't find an article — a page too sparse for its heuristic is
  // still worth ingesting as-is rather than discarding.
  const fallbackDom = new JSDOM(html, { url });
  return {
    title: fallbackDom.window.document.title || url,
    contentHtml: fallbackDom.window.document.body?.innerHTML ?? "",
  };
}
