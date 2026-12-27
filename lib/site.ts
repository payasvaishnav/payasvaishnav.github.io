import fs from "node:fs";
import path from "node:path";
import { remark } from "remark";
import gfm from "remark-gfm";
import html from "remark-html";

/** Home page text from content/site, as HTML. Web links open in a new tab. */
export async function getSiteText(name: "intro" | "about" | "around") {
  const markdown = fs.readFileSync(path.join(process.cwd(), "content", "site", `${name}.md`), "utf8");
  const result = await remark().use(gfm).use(html).process(markdown);
  return result.toString().replace(/<a href="(https?:[^"]*)"/g, '<a href="$1" target="_blank" rel="noopener noreferrer"');
}
