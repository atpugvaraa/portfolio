"use client";

import * as resume from "@/resume.json";

export type Role = {
  title: string;
  company: string;
  dates: string;
  points: string[];
};
export const Role = (init: {
  title: string;
  company: string;
  dates: string;
  points: string[];
}): Role => ({ ...init });
export const roles = Array.from<any>(resume.roles).map(($0) =>
  Role({
    title: String($0.title),
    company: String($0.company),
    dates: String($0.dates),
    points: Array.from<any>($0.points).map(($0) => String($0)),
  }),
);

export const Roles = () => {
  return (
    <ul className={"roles"} aria-label={"Experience"}>
      {roles.map((role) => (
        <li key={role.title}>
          <b>{role.title}</b>
          <span>{role.company}</span>
          <small>{role.dates}</small>
        </li>
      ))}
    </ul>
  );
};

export const Experience = () => {
  return (
    <section>
      <h2>{"Experience"}</h2>
      <ul className={"jobs"}>
        {roles.map((role) => (
          <li key={role.title}>
            <b>{role.title}</b>
            <span className={"when"}>{`${role.company}, ${role.dates}`}</span>
            {role.points.map((point) => (
              <span key={point}>{point}</span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
};
