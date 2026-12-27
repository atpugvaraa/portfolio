"use client";

import { Project } from "@/views/Projects";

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
