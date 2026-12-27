"use client";
import { useEffect, useState } from "react";

import { Project, projectGroups } from "@/views/Projects";

const { window } = globalThis as any;

async function otherProjects(): Promise<Project[]> {
  let listed = ["atpugvaraa", "portfolio"];
  for (const group of projectGroups) {
    for (const project of group.projects) {
      listed = listed.concat([project.name.toLowerCase()]);
    }
  }
  try {
    const answer: any = await window.fetch("/api/repos");
    const found: any = await answer.json();
    return Array.from<any>(found.repos)
      .map(($0) =>
        Project({
          name: String($0.name),
          url: String($0.url),
          text: String($0.text),
        }),
      )
      .filter(($0) => !listed.includes($0.name.toLowerCase()));
  } catch {
    return [];
  }
}

export const ProjectList = ({
  projects,
  style,
}: {
  projects: Project[];
  style: string;
}) => {
  return (
    <ul className={style}>
      {projects.map((project) => (
        <li key={project.name}>
          <a href={project.url}>
            <b>{project.name}</b>
            {!(project.text.length === 0) && <span>{project.text}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
};

export const Rest = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  useEffect(() => {
    (async () => setProjects(await otherProjects()))();
  }, []);

  return (
    <>
      {!(projects.length === 0) && (
        <section>
          <h2>{"And the rest"}</h2>
          <ProjectList projects={projects} style={"rest"} />
        </section>
      )}
    </>
  );
};
