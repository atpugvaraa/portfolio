// Sends a push through ntfy (free, no account). The comment itself stays out of it: ntfy topics are not private.
export async function notify(message: string) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  try {
    await fetch(process.env.NTFY_URL ?? 'https://ntfy.sh', {
      method: 'POST', body: JSON.stringify({ topic, title: 'Portfolio', message }), signal: AbortSignal.timeout(5000),
    });
  } catch (error) { console.error('Notification not sent', error); }
}
