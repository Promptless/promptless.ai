import { bookingListener, discoveryLink, discoveryMetadata } from './discovery';

type Embed = (command: 'init' | 'inline' | 'open', options?: Record<string, unknown>) => void;
type BookingWindow = Window & {
  SavvyCal?: Embed;
  posthog?: Parameters<typeof discoveryMetadata>[3];
};

function stored(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

let embed: Promise<Embed> | undefined;

function loadEmbed() {
  if (!embed) {
    embed = new Promise<Embed>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://embed.savvycal.com/v1/embed.js';
      script.onload = () => {
        const api = (window as BookingWindow).SavvyCal;
        if (!api) return reject(new Error('Missing SavvyCal embed'));
        api('init');
        resolve(api);
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return embed;
}

export async function mountDiscovery() {
  const root = document.querySelector<HTMLElement>('[data-discovery]');
  if (!root || root.dataset.mounted) return;
  root.dataset.mounted = 'true';
  const analytics = () => (window as BookingWindow).posthog;
  const metadata = discoveryMetadata(new URL(location.href), root.dataset.campaign, stored, analytics());
  let api: Embed;
  try {
    api = await loadEmbed();
  } catch {
    // The direct link remains available, including when scripts are blocked.
    embed = undefined;
    return;
  }
  if (!root.isConnected) return;
  const listener = bookingListener(analytics, metadata) as EventListener;
  window.addEventListener('savvycal.scheduled', listener);
  document.addEventListener('astro:before-swap', () => window.removeEventListener('savvycal.scheduled', listener), { once: true });

  const form = root.querySelector<HTMLFormElement>('[data-booth-form]');
  if (form) {
    root.dataset.popupReady = 'true';
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      api('open', {
        link: discoveryLink,
        displayName: data.get('name'),
        email: data.get('email'),
        metadata: {
          ...metadata,
          company: data.get('company'),
          'docs-audit': data.get('docs-audit') || 'false',
          content: 'customer-facing-docs',
        },
      });
    });
    return;
  }
  api('inline', {
    link: discoveryLink,
    selector: '#discovery-calendar',
    theme: 'dark',
    hideAvatar: true,
    view: 'month',
    email: stored('pl_demo_email'),
    metadata,
  });
  const fallback = root.querySelector<HTMLElement>('[data-scheduling-fallback]');
  if (fallback && root.querySelector('iframe')) fallback.hidden = true;
}
