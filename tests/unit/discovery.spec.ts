import assert from 'node:assert/strict';
import test from 'node:test';
import { bookingListener, discoveryLink, discoveryMetadata } from '../../src/lib/discovery';

test('preserves attribution and content intent without copying arbitrary parameters', () => {
  const page = new URL('https://promptless.ai/meet?utm_campaign=pig-launch&utm_source=skill-issue&content=agent-instructions&email=secret@example.com');
  const result = discoveryMetadata(page, undefined, key => key === 'pl_ph_session_id' ? 'stored' : null,
    { get_distinct_id: () => 'visitor', get_session_id: () => 'later' });
  assert.deepEqual(result, {
    meeting_type: 'discovery', source: '/meet', campaign: 'pig-launch', utm_campaign: 'pig-launch',
    utm_source: 'skill-issue', content: 'agent-instructions', posthog_distinct_id: 'visitor', posthog_session_id: 'stored',
  });
});

test('the landing page owns its campaign even with storage restricted', () => {
  const page = new URL('https://promptless.ai/lavacon?utm_campaign=another');
  const result = discoveryMetadata(page, 'lavacon-2026', () => { throw new Error('blocked'); });
  assert.equal(result.campaign, 'lavacon-2026');
  assert.equal(result.source, '/lavacon');
  assert.equal(result.utm_campaign, 'another');
});

test('counts completed Discovery bookings once and keeps extra contact data out of the signal', () => {
  const events: unknown[] = [];
  const listen = bookingListener(() => ({ capture: (...args) => events.push(args) }),
    { source: '/meet', meeting_type: 'discovery' });
  for (const [id, link] of [['unrelated', 'other'], ['', discoveryLink], ['one', discoveryLink], ['one', discoveryLink]]) {
    listen(new CustomEvent('savvycal.scheduled', { detail: { id, link, email: 'sarah@example.com' } }));
  }
  assert.deepEqual(events, [['demo_booked', { provider: 'savvycal', booking_uid: 'one', meeting_type: 'discovery', source: '/meet' }]]);
});
