import "@/app/work/work.css";

import { ProjectList } from "@/views/ProjectList";

import { projectGroups } from "@/views/Projects";

import { Experience } from "@/views/Roles";

export const metadata = {
  title: "All my work, Aarav Gupta",
  description:
    "Everything Aarav Gupta has built: apps, tools, iOS research and open source.",
};

export default function WorkPage() {
  return (
    <main className={"work"}>
      <header>
        <h1>{"All my work"}</h1>
        <nav aria-label={"Elsewhere"}>
          <a href={"/"}>{"Back to the page"}</a>
          <a href={"/resume"}>{"Resume"}</a>
          <a href={"https://github.com/atpugvaraa"}>{"GitHub"}</a>
          <a href={"https://www.linkedin.com/in/atpugvaraa"}>{"LinkedIn"}</a>
          <a href={"https://x.com/atpugvaraa"}>{"X"}</a>
        </nav>
      </header>
      <Experience />
      {projectGroups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <ProjectList
            projects={group.projects}
            style={group.isSmall ? "rest" : ""}
          />
        </section>
      ))}
    </main>
  );
}
