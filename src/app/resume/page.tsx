import "@/app/resume/resume.css";

import * as resume from "@/resume.json";

export const metadata = {
  title: "Resume, Aarav Gupta",
  description:
    "Aarav Gupta’s resume: iOS development, Apple platforms and mobile security. Read it here or save it as a PDF or Word file.",
};

const file = "/resume/Aarav_Gupta_Resume";

export default function ResumePage() {
  return (
    <main className={"resume"}>
      <nav>
        <a href={"/"}>{"Back to the page"}</a>
        <div role={"group"} aria-label={"Save as"}>
          <span>{"Save as"}</span>
          <SaveLink name={"PDF"} type={"pdf"} />
          <SaveLink name={"Word"} type={"docx"} />
          <SaveLink name={"Plain text"} type={"txt"} />
        </div>
      </nav>
      <article dangerouslySetInnerHTML={{ __html: resume.html }} />
    </main>
  );
}

export const SaveLink = ({ name, type }: { name: string; type: string }) => {
  return (
    <a href={`${file}.${type}`} download={true}>
      {name}
    </a>
  );
};
