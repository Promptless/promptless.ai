// Takes an email on our own page, sends it to us, and opens the calendar in a new tab with it filled in.
import { bookingPage, discoveryMetadata } from './discovery';

type Analytics = Parameters<typeof discoveryMetadata>[3] & { capture?: (event: string, properties: Record<string, unknown>) => void };

const CAMPAIGN = 'readiness_review';
const RETRY_MS = 1500;

function stored(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function store(key: string, value: string | undefined) {
  try { if (value) sessionStorage.setItem(key, value); } catch { /* Storage can be blocked. Only /meet uses it, to fill in the email. */ }
}

/** Posts the form to Formspark. `keepalive` lets it finish if the visitor leaves the page. */
async function send(form: HTMLFormElement, body: string) {
  const response = await fetch(form.action, {
    method: 'POST',
    body,
    keepalive: true,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`Formspark answered ${response.status}`);
}

/** The last email that each form sent, so pressing the button again opens the calendar without a second message to us. */
const sent = new WeakMap<HTMLFormElement, string>();

/** Sends the email in `form` to us and opens the calendar. Returns the address of the calendar. */
export function requestReview(form: HTMLFormElement): string {
  const data = new FormData(form);
  const email = String(data.get('email') ?? '').trim();
  const analytics = (window as Window & { posthog?: Analytics }).posthog;

  if (sent.get(form) !== email) {
    sent.set(form, email);
    data.delete('_redirect');
    data.set('email', email);
    const body = new URLSearchParams([...data].map(([key, value]) => [key, String(value)])).toString();
    void send(form, body)
      .catch(() => new Promise((resolve) => setTimeout(resolve, RETRY_MS)).then(() => send(form, body)))
      .catch((error: unknown) => {
        console.error('Could not send the email for a readiness review', error);
        sent.delete(form);
      });
    analytics?.capture?.('email_captured', { intent: 'demo', location: form.dataset.bookReview, campaign: CAMPAIGN, $set: { email } });
  }

  store('pl_demo_email', email);
  store('pl_ph_distinct_id', analytics?.get_distinct_id?.());
  store('pl_ph_session_id', analytics?.get_session_id?.());

  const page = bookingPage(email, discoveryMetadata(new URL(location.href), CAMPAIGN, stored, analytics));
  const tab = window.open(page, '_blank');
  if (tab) tab.opener = null;
  else location.assign(page); // The browser doesn't allow a new tab.
  return page;
}
