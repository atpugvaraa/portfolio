// Turns resume.tex into everything else: the PDF, Word, plain text, and src/resume.json for the pages.
// Needs LaTeX and pandoc once: brew install tectonic pandoc
import { $ } from "bun";

$.cwd(import.meta.dir);
const site = `${import.meta.dir}/../next.js-src`;
const name = `${site}/public/resume/Aarav_Gupta_Resume`;
const tex = await Bun.file(`${import.meta.dir}/resume.tex`).text();
const words = tex.slice(tex.indexOf("\\begin{document}") + 16, tex.indexOf("\\end{document}"));
const styled = async (file: string) => new Response((await Bun.file(`${import.meta.dir}/${file}`).text()) + "\n" + words);

await $`mkdir -p .build`;
await $`tectonic --chatter minimal --outdir .build resume.tex`;
await $`cp .build/resume.pdf ${name}.pdf`;
await $`pandoc -f latex -t docx -o ${name}.docx < ${await styled("word.tex")}`;
await $`pandoc -f latex -t plain --wrap=none -o ${name}.txt < ${await styled("word.tex")}`;
const html = (await $`pandoc -f latex -t html --wrap=none --shift-heading-level-by=1 < ${await styled("web.tex")}`.text())
  .replace(/<h2 class="unnumbered">(.*?)<\/h2>/, "<h1>$1</h1>"); // the first one is my name

const text = (html: string) => html.replace(/<[^>]+>/g, "").replaceAll("&amp;", "&").trim();
const experience = html.slice(html.indexOf('id="experience"'), html.indexOf('id="open-source"'));
const roles = experience.split('class="unnumbered role"').slice(1).map((role) => {
  const [title, dates, company, place] = [...role.matchAll(/<(?:h3|p)[^>]*>(.*?)<\/(?:h3|p)>/g)].map((m) => text(m[1]));
  const points = [...role.matchAll(/<li>(.*?)<\/li>/gs)].map((m) => text(m[1]));
  return { title, dates, company: company.split(" | ")[0], place, points };
});
if (!roles.length || roles.some((role) => !role.place || !role.points.length)) throw new Error("Couldn't read the roles under Experience");
await Bun.write(`${site}/src/resume.json`, JSON.stringify({ html, roles }, null, 2) + "\n");
console.log(`Built the PDF, Word, text and web versions (${roles.length} roles)`);
