export const discoveryLink = 'promptless/discovery';
export const discoveryUrl = `https://savvycal.com/${discoveryLink}`;

/**
 * The booking page with an email filled in, and where the visitor came from recorded on the booking.
 * https://docs.savvycal.com/prefilling-data-on-scheduling-links
 * https://docs.savvycal.com/storing-custom-metadata-on-events
 */
export function bookingPage(email: string, metadata: Record<string, string>) {
  const page = new URL(discoveryUrl);
  page.searchParams.set('email', email);
  for (const [key, value] of Object.entries(metadata)) page.searchParams.set(`metadata[${key}]`, value);
  return page.href;
}

type Tracking = {
  get_distinct_id?: () => string;
  get_session_id?: () => string;
  capture?: (event: string, properties: Record<string, string>) => void;
};

export function discoveryMetadata(
  page: URL,
  campaign: string | undefined,
  stored: (key: string) => string | null,
  analytics?: Tracking,
) {
  const params = page.searchParams;
  const metadata: Record<string, string> = { meeting_type: 'discovery', source: page.pathname };
  const campaignName = campaign || params.get('utm_campaign');
  if (campaignName) metadata.campaign = campaignName;
  for (const key of ['utm_campaign', 'utm_medium', 'utm_source', 'utm_content', 'utm_term']) {
    const value = params.get(key);
    if (value) metadata[key] = value;
  }
  const content = params.get('content');
  if (content === 'customer-facing-docs' || content === 'agent-instructions') metadata.content = content;
  try {
    const distinct = stored('pl_ph_distinct_id') || analytics?.get_distinct_id?.();
    const session = stored('pl_ph_session_id') || analytics?.get_session_id?.();
    if (distinct) metadata.posthog_distinct_id = distinct;
    if (session) metadata.posthog_session_id = session;
  } catch {
    // Tracking can be blocked independently of scheduling.
  }
  return metadata;
}

// https://docs.savvycal.com/embedding-links-on-your-website
export function bookingListener(analytics: () => Tracking | undefined, metadata: Record<string, string>) {
  const seen = new Set<string>();
  return ({ detail }: CustomEvent) => {
    if (detail?.link !== discoveryLink || typeof detail.id !== 'string' || !detail.id || seen.has(detail.id)) return;
    seen.add(detail.id);
    analytics()?.capture?.('demo_booked', {
      provider: 'savvycal',
      booking_uid: detail.id,
      meeting_type: metadata.meeting_type,
      source: metadata.source,
      ...(metadata.campaign && { campaign: metadata.campaign }),
    });
  };
}
