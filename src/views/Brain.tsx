"use client";
import { useEffect, useRef, useState } from "react";

import { Drift, DriftLink } from "@/views/Drift";

import { calmMotion, find } from "@/views/Helpers";

const { window } = globalThis as any;

export type Comment = { id: string; name: string; body: string; reply: string };
export const Comment = (init: {
  id: string;
  name: string;
  body: string;
  reply: string;
}): Comment => ({ ...init });
export type Thought = {
  id: string;
  body: string;
  kind: string;
  from: string;
  date: string;
  comments: Comment[];
};
export const Thought = (init: {
  id: string;
  body: string;
  kind: string;
  from: string;
  date: string;
  comments: Comment[];
}): Thought => ({ ...init });
async function loadThoughts(): Promise<Thought[]> {
  const answer: any = await window.fetch("/api/thoughts");
  const found: any = await answer.json();
  return Array.from<any>(found.thoughts).map((thought) =>
    Thought({
      id: String(thought.id),
      body: String(thought.body),
      kind: String(thought.kind),
      from: thought.from_id == null ? "" : String(thought.from_id),
      date: String(thought.created_at),
      comments: Array.from<any>(thought.comments).map((comment) =>
        Comment({
          id: String(comment.id),
          name: comment.name == null ? "Someone" : String(comment.name),
          body: String(comment.body),
          reply: comment.reply == null ? "" : String(comment.reply),
        }),
      ),
    }),
  );
}
function leave(e: any) {
  if (
    calmMotion().matches === true ||
    e.metaKey === true ||
    e.ctrlKey === true ||
    e.shiftKey === true
  ) {
    return;
  }
  e.preventDefault();
  find(".brain").classList.add("leaving");
  window.setTimeout(() => window.location.assign("/"), 220);
}
function rememberBrain() {
  window.addEventListener("pagehide", () =>
    window.sessionStorage.setItem("brain", "1"),
  );
  window.addEventListener("pageshow", () =>
    find(".brain").classList.remove("leaving"),
  );
}
function day(date: string): string {
  return String(
    new window.Date(date).toLocaleDateString(window.undefined, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
  );
}
function short(text: string): string {
  return text.length > 90 ? `${String(Array.from(text).slice(0, 88))}…` : text;
}
let head: Drift | null = null;

export const Brain = () => {
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [status, setStatus] = useState("Thinking…");
  const [hasFailed, setHasFailed] = useState(false);
  const [openID, setOpenID] = useState("");
  const [isStill, setIsStill] = useState(false);
  const load = async () => {
    setHasFailed(false);
    try {
      const loaded = await loadThoughts();
      setThoughts(loaded);
      setStatus(
        loaded.length === 0
          ? "Nothing in here right now. Rare."
          : "Throw them around. Tap one to answer back.",
      );
    } catch {
      setStatus("My thoughts didn’t load.");
      setHasFailed(true);
    }
  };
  useEffect(() => {
    rememberBrain();
    (async () => await load())();
    return () => {
      head?.stop();
    };
  }, []);
  useEffect(() => {
    head?.stop();
    head = new Drift(
      thoughts
        .filter(($0) => !($0.from.length === 0))
        .map(($0) => DriftLink({ from: $0.from, to: $0.id })),
      (id) => setOpenID(id),
    );
    head!.hold(isStill);
  }, [thoughts]);
  const previous1 = useRef(isStill);
  useEffect(() => {
    if (previous1.current === isStill) return;
    previous1.current = isStill;
    head?.hold(isStill);
  }, [isStill]);
  const previous2 = useRef(openID);
  useEffect(() => {
    if (previous2.current === openID) return;
    previous2.current = openID;
    const panel: any = find("dialog");
    if (!(openID.length === 0) && panel.open !== true) {
      panel.showModal();
    }
    if (openID.length === 0 && panel.open === true) {
      panel.close();
    }
    head?.focus(openID, panel);
  }, [openID]);

  return (
    <main className={openID.length === 0 ? "brain" : "brain reading"}>
      <canvas aria-hidden={true} />
      <div className={"title"} data-body={"title"}>
        <h1>
          {"Inside"}
          <br />
          {"my head"}
        </h1>
        <p role={"status"}>{status}</p>
        {hasFailed && (
          <button
            className={"plain"}
            onClick={() => (async () => await load())()}
          >
            {"Try again"}
          </button>
        )}
      </div>
      <ul>
        {thoughts.map((thought) => (
          <li
            key={thought.id}
            className={thought.id === openID ? "active" : ""}
            data-body={thought.id}
            data-kind={thought.kind}
          >
            <button aria-haspopup={"dialog"} onClick={() => {}}>
              <span>{thought.body}</span>
            </button>
          </li>
        ))}
      </ul>
      <footer className={"brain-bar"}>
        <a href={"/"} onClick={(e: any) => leave(e)}>
          {"Back to the page"}
        </a>
        {!(thoughts.length === 0) && (
          <>
            <button onClick={() => setIsStill((isStill) => !isStill)}>
              {isStill ? "Let them drift" : "Hold still"}
            </button>
            <button
              onClick={($0) => {
                const others = thoughts.filter(($0) => $0.id !== openID);
                if (!(others.length === 0)) {
                  setOpenID(
                    others[Math.floor(Math.random() * others.length)]!.id,
                  );
                }
              }}
            >
              {"Distract me"}
            </button>
          </>
        )}
      </footer>
      <dialog
        aria-labelledby={"open-thought"}
        onClose={() => {
          find(`[data-body=\"${openID}\"] button`).focus({
            preventScroll: true,
          });
          setOpenID("");
        }}
        onClick={(e: any) => {
          if (e.target === e.currentTarget) {
            e.currentTarget.close();
          }
        }}
      >
        {thoughts
          .filter(($0) => $0.id === openID)
          .map((thought) => (
            <Reading
              key={thought.id}
              thought={thought}
              all={thoughts}
              onOpen={(id) => setOpenID(id)}
            />
          ))}
      </dialog>
    </main>
  );
};

export const Reading = ({
  thought,
  all,
  onOpen,
}: {
  thought: Thought;
  all: Thought[];
  onOpen: (a: string) => void;
}) => {
  useEffect(() => {
    find("#open-thought").focus();
    find("dialog").scrollTo(0, 0);
  }, []);

  return (
    <article className={"reading-panel"}>
      <button className={"close"} onClick={() => find("dialog").close()}>
        {"Close"}
      </button>
      <h2
        id={"open-thought"}
        tabIndex={-1}
        data-long={thought.body.length > 140 ? true : undefined}
      >
        {thought.body}
      </h2>
      <time dateTime={thought.date}>{day(thought.date)}</time>
      {all.some(($0) => $0.id === thought.from || $0.from === thought.id) && (
        <nav aria-label={"Linked thoughts"}>
          {all
            .filter(($0) => $0.id === thought.from)
            .map((other) => (
              <p key={other.id}>
                {"I got here from "}
                <button onClick={() => onOpen(other.id)}>
                  {short(other.body)}
                </button>
              </p>
            ))}
          {all
            .filter(($0) => $0.from === thought.id)
            .map((other) => (
              <p key={other.id}>
                {"Which made me think of "}
                <button onClick={() => onOpen(other.id)}>
                  {short(other.body)}
                </button>
              </p>
            ))}
        </nav>
      )}
      {!(thought.comments.length === 0) && (
        <ol>
          {thought.comments.map((comment) => (
            <li key={comment.id}>
              <b>{comment.name}</b>
              <p>{comment.body}</p>
              {!(comment.reply.length === 0) && (
                <div>
                  <b>{"Aarav"}</b>
                  <p>{comment.reply}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <Answer id={thought.id} />
    </article>
  );
};

export const Answer = ({ id }: { id: string }) => {
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [website, setWebsite] = useState("");
  const [note, setNote] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const send = async () => {
    setIsSending(true);
    setNote("");
    try {
      const answer: any = await window.fetch(`/api/thoughts/${id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: window.JSON.stringify({
          body: text,
          name: name,
          website: website,
        }),
      });
      const result: any = await answer.json();
      setIsSent(answer.ok === true);
      setNote(String(answer.ok === true ? result.message : result.error));
    } catch {
      setNote("That didn’t send. Check your connection and try again.");
    }
    setIsSending(false);
  };

  return (
    <form
      onSubmit={(e: any) => {
        e.preventDefault();
        (async () => await send())();
      }}
    >
      {!isSent && (
        <>
          <label>
            {"Answer back"}
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              required={true}
              maxLength={1000}
              rows={3}
            />
          </label>
          <label>
            {"Your name, if you want"}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoComplete={"nickname"}
            />
          </label>
          <input
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
            className={"trap"}
            name={"website"}
            tabIndex={-1}
            autoComplete={"off"}
            aria-hidden={true}
          />
          <button
            className={"solid"}
            type={"submit"}
            disabled={isSending}
            onClick={() => {}}
          >
            {isSending ? "Sending" : "Send"}
          </button>
        </>
      )}
      <p role={"status"}>{note}</p>
    </form>
  );
};
