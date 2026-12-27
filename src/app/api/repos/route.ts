// My public repos, newest first. Asked once a day, so new projects turn up on their own.
export const revalidate = 86400;

type Repo = { name: string; html_url: string; description: string | null; fork: boolean };

export async function GET() {
  try {
    const answer = await fetch('https://api.github.com/users/atpugvaraa/repos?per_page=100&sort=pushed', { next: { revalidate } });
    if (!answer.ok) return Response.json({ repos: [] });
    const repos: Repo[] = await answer.json();
    return Response.json({ repos: repos.filter((r) => !r.fork).map((r) => ({ name: r.name, url: r.html_url, text: r.description ?? '' })) });
  } catch {
    return Response.json({ repos: [] });
  }
}
