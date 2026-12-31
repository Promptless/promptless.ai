# Marketing Event Glossary

Canonical reference for every PostHog event on promptless.ai.
Add new events here first, then implement.

## Conventions

- Snake_case, past tense: `email_captured`, `section_viewed`
- `location` — where on the site: `hero`, `nav`, `demo_page`, `blog`, `pricing_growth`, etc.
- `$set: { email }` — always identify when we capture an email
- `transport: 'sendBeacon'` — for events that fire on navigation/unload

---

## `demo_booked`

The Discovery embed records a confirmed scheduling event once per booking ID. It includes `booking_uid`, `provider`, `meeting_type`, `source` (the originating page) and `campaign` when present. Do not count a form submission as a booking. Reconcile by provider and booking ID before combining this signal with server-side reporting.

The homepage opens SavvyCal in its own tab, where this event can't fire. Those bookings carry `campaign: readiness_review`, the visitor's `posthog_distinct_id` and the rest of `discoveryMetadata` in their SavvyCal metadata instead.

## `email_captured`

Fires every time a visitor gives us their email, regardless of context.

| Property | Type | Description |
|----------|------|-------------|
| `intent` | string | Why they gave it: `demo`, `newsletter`, `free_tool` |
| `location` | string | Where: `hero`, `home_readiness` (the homepage's last band), `demo_page`, `blog`, `free_tools` |
| `campaign` | string | Campaign slug or empty. `readiness_review` on the homepage |
| `meeting` | string | `/lavacon` only: `follow_up`, the follow-up call tile that opens the form. Events before 2026-10-27 can also carry `booth`. |
| `$set: { email }` | string | Always set to identify the person |

**Sources**: booking-request.ts (the homepage), AgentInstructionsHero.astro, DemoBooking.astro, BlogRequestDemo.astro,
BlogNewsletterCTA.astro, BrokenLinkReportForm.astro

Replaces the old `demo_requested`, `blog_demo_requested`, and
`blog_newsletter_subscribed` events. The `broken_link_report_submitted` event
still fires separately with tool-specific properties — but `email_captured`
fires alongside it.

---

## `cta_clicked`

Fires on click of any element with `data-track-action`. Already implemented in
`AnalyticsClickTracker.astro`.

| Property | Type | Description |
|----------|------|-------------|
| `action` | string | What the CTA does (see values below) |
| `funnel_stage` | string | `conversion` or `evaluation` |
| `location` | string | Where the CTA lives |
| `campaign` | string | Campaign slug or empty |
| `link_url` | string | href of the element |

Current `action` values:

| action | locations |
|--------|-----------|
| `book_demo` | `hero`, `home_readiness` (the homepage's last band), `nav`, `mobile_menu`, `pricing_growth`, `pricing_enterprise`, `docs_welcome`, `docs_get_started`, `customers_listing`, `agent_governance_footer` |
| `open_factory_spot` | `hero` (homepage: a press on a marker in the picture of the factory; `campaign` is the place: `funnel`, `strategy`, `checks`, `tests`, `lens`, `held`, `team`, or `out`. Pointing at a marker opens its note too, without an event) |
| `open_booking_form` | `hero`, `home_readiness` (homepage: opens or closes the box that asks for an email; its Book button is `book_demo`) |
| `open_setup_prompt` | `hero` (homepage: opens or closes the box with the sentence that sets up a Docs Factory from an agent) |
| `copy_setup_prompt` | `hero`, `home_readiness` (the homepage's last band); copies that sentence |
| `view_docs_tool` | `home_community` (homepage: a tool or framework on the wall, with its author's surname in `campaign`) |
| `view_solution` | `what_it_maintains` (homepage card; `docs` in `campaign`) |
| `sign_up` | `nav`, `mobile_menu`, `pricing_startup` |
| `sign_in` | `nav`, `mobile_menu` |
| `watch_demo` | `jobs_page` |
| `use_free_tool` | `free_tools` |
| `view_commits` | `home_real_change` (homepage: the pull request behind the timeline), `home_public_updates` (homepage: a translation, such as `helm-ja` in `campaign`), `demo_social_proof` |
| `read_security_docs` | `home_stack` (homepage) |
| `hero_toolchain` | `home_stack` (homepage logos on the belt; the tool in `campaign`) |
| `read_customer_story` | `customers_listing` (the `/customers` page); the story's URL is in `link_url` |
| `ask_ai` | `homepage_ask_ai` (provider in `campaign`: `claude`, `chatgpt`, `gemini`, or `perplexity`) |
| `wtd_sign_up` | `hero_callout` |
| `banner_cta` | `announcement_banner` |
| `choose_meeting` | `lavacon_hero_follow_up` (the `/lavacon` tile that opens the booking form for a follow-up call; events before 2026-10-27 can also carry `lavacon_hero_booth`) |
| `view_dogbench` | `footer` (Content column link), `home_best_agent` (homepage: the card beside "Powered by the best agent for documentation"); both open dogbench.ai |
| `select_docs_product` | `nav`, `mobile_menu`, `docs_sidebar`, `footer` (product ID in `campaign`: `for_docs` or `agent_instructions`) |
| `book_demo` (Agent Score) | `agent_score_landing`, `agent_score_report` (the Promptless block at the end of each Agent Score page) |
| `read_blog_post` | `agent_score_landing`, `agent_score_report` (links to the "We scored 100" post) |
| `view_agent_score_report` | `agent_score_leaderboard` (a leaderboard entry) |
| `share_agent_score` | `agent_score_report` (network in `campaign`: `x` or `linkedin`) |
| `view_agent_score_json` | `agent_score_report` (opens the public JSON for the site) |
| `view_agent_score_markdown` | `agent_score_report` ("Agent mode", the `.md` twin) |
| `view_afdocs`, `view_afdocs_author`, `view_agent_docs_spec` | `agent_score_diy`, `agent_score_credit` (credit links to afdocs, Dachary Carey, and the spec) |
| `view_home` | `agent_score_credit` |

The `nav` row is the highest-traffic CTA location — after the Apr 2026 redesign
it holds three buttons: Sign in (`sign_in`), Get a demo (`book_demo`), and
Start for free (`sign_up`).

Also fires `gtag('event', 'cta_click', ...)` for Google Analytics.

---

## `section_viewed`

Fires when a tracked section enters the viewport (50%+ visible). Once per
section per page load.

| Property | Type | Description |
|----------|------|-------------|
| `section` | string | Section name: `overview`, `docs-factory`, `directing`, `what-it-maintains`, `testimonials`, `community`, `best-agent`, `stack`, `readiness`, `smarter-agents`, `improvement-stats`, `how-promptless-works`, `capabilities`, `ask-ai`, `agent-differentiation`, `agent-impact-examples`, `agent-mid-cta`, `agent-learning-loop`, `agent-governance`, `agent-faq`, or `agent-final-cta` |
| `page` | string | Pathname |

**Component**: Inline IntersectionObserver in `posthog.astro`. Elements opt in
with `data-section-tracked="<name>"` — a data attribute (not id) so the desktop
and mobile testimonials variants can share a name without duplicate ids.

---

## `scroll_depth`

Fires at 25%, 50%, 75%, 100% scroll milestones on blog posts. Once per
milestone per page load.

| Property | Type | Description |
|----------|------|-------------|
| `percent` | number | `25`, `50`, `75`, `100` |
| `page` | string | Blog post pathname |

**Component**: Inline script scoped to blog post pages, measuring scroll
relative to the article content area.

---

## `video_played`

Fires when a visitor starts playing an embedded video.

| Property | Type | Description |
|----------|------|-------------|
| `video_id` | string | Video identifier (YouTube video ID or slug) |
| `video_title` | string | Human-readable title |
| `location` | string | Page where the video appears: `demo` |

**Component**: `VideoEmbed.astro`. Not yet implemented.

---

## `video_progress`

Fires at 25%, 50%, 75%, 100% watch milestones.

| Property | Type | Description |
|----------|------|-------------|
| `video_id` | string | Same as `video_played` |
| `percent` | number | `25`, `50`, `75`, `100` |
| `seconds_watched` | number | Elapsed watch time |

**Component**: `VideoEmbed.astro` (YouTube IFrame Player API). Not yet implemented.

---

## `banner_dismissed`

Fires when a visitor closes an announcement banner.

| Property | Type | Description |
|----------|------|-------------|
| `campaign` | string | Banner campaign slug (e.g. `wtd_pre_conference`) |

**Component**: `AnnouncementBanner.astro`

---

## `pricing_bundle_changed`

Fires when a visitor changes the Growth plan page-range dropdown on /pricing.

| Property | Type | Description |
|----------|------|-------------|
| `bundle_id` | string | e.g. `growth-200-500` |
| `bundle_label` | string | e.g. `200-500 Pages` |
| `price_label` | string | e.g. `$500-$1,000/mo` |

**Component**: `GrowthBundleSelector.astro`

---

## `site_searched`

Fires after a nonempty Starport search query completes and remains current for
200ms. Queries run immediately; only analytics are debounced. The Starport event bridge in `posthog.astro` replaces the
old Pagefind observer.

| Property | Type | Description |
|----------|------|-------------|
| `query` | string | Search text |
| `page_url` | string | Pathname where the search happened |
| `results` | number | Number of displayed results |
| `latency_ms` | number | Input-to-results duration, including initial loading but excluding the analytics debounce |
| `query_ms` | number | Search execution time in the worker |

---

## `broken_link_report_submitted`

Fires when a visitor submits the broken link checker tool. Already implemented
in `BrokenLinkReportForm.astro`. Note: `email_captured` also fires alongside
this event.

| Property | Type | Description |
|----------|------|-------------|
| `target_url` | string | URL to scan |
| `check_external` | boolean | Include external links |
| `check_anchors` | boolean | Include anchor links |
| `max_pages` | number \| null | Page limit |
| `$set: { email }` | string | Identifies the visitor |

---

## Agent Score events

Fired by the Agent Score pages (`/agent-score`, `/agent-score/<site>`). Source
files live in `src/components/agent-score/`; captures go through the guarded
helper in `src/lib/agent-score/client/analytics.ts`. No email is collected, so
none of these set `$set`.

### `agent_score_scan_requested`

Fires when a visitor submits the Agent Score URL form, before the request.
Also sends `gtag('event', 'cta_click', { action: 'agent_score_scan' })`.

| Property | Type | Description |
|----------|------|-------------|
| `target_url` | string | Normalized URL to scan (`https://host/path`) |
| `location` | string | `agent_score_hero` (landing) or `agent_score_not_found` (unscored or invalid site page) |

**Source**: ScanForm.astro

### `agent_score_rescan_requested`

Fires when a visitor clicks Rescan on a report page.

| Property | Type | Description |
|----------|------|-------------|
| `slug` | string | Site slug, e.g. `docs.stripe.com` or `stripe.com/docs` |
| `location` | string | `agent_score_report` |

**Source**: ReportClient.astro

### `agent_score_scan_cancelled`

Fires when a visitor clicks Cancel in a scan progress panel. The page stops
polling; the scan itself still finishes on the backend.

| Property | Type | Description |
|----------|------|-------------|
| `slug` | string | Site slug being scanned |
| `location` | string | `agent_score_hero`, `agent_score_not_found`, or `agent_score_report` |
| `elapsed_seconds` | number | Seconds since the scan was requested or the page began following it |

**Source**: ScanForm.astro, ReportClient.astro

### `agent_score_fix_prompt_copied`

Fires after the "Copy fix prompt" button copies the generated agent prompt.

| Property | Type | Description |
|----------|------|-------------|
| `slug` | string | Site slug |
| `location` | string | `agent_score_report` |

**Source**: ReportSummary.astro (wired by `src/lib/agent-score/client/copy.ts`)

### `agent_score_badge_copied`

Fires after the badge popover copies the markdown embed snippet.

| Property | Type | Description |
|----------|------|-------------|
| `slug` | string | Site slug |
| `location` | string | `agent_score_report` |

**Source**: ReportHeader.astro (wired by `src/lib/agent-score/client/copy.ts`)

---

## Implementation Priority

1. `email_captured` — consolidate all email capture, highest analytical value
2. `section_viewed` — understand homepage engagement depth
3. `pricing_bundle_changed` — understand pricing interest signals
4. `banner_dismissed` — measure banner effectiveness
5. `scroll_depth` — blog content engagement
6. `video_played` — homepage is on YouTube as of 2026-04-16, ready to implement
7. `video_progress` — homepage is on YouTube as of 2026-04-16, ready to implement

## Search and assistant events

The Starport plugin emits these browser events through the existing PostHog
setup. All events include `page_url`. The server exports full conversations
separately through the [AI tracing integration](analytics.md#ask-ai-traces).

| Event | Additional properties |
| --- | --- |
| `site_search_result_clicked` | `query`, `url`, `position`, `source` (`search`, `recent`, or `starter`) |
| `site_search_error` | `code` |
| `docs_assistant_question` | `question`, `question_length` |
| `docs_assistant_source_clicked` | `url` |
| `docs_assistant_latency` | `stage` (`first_text` or `complete`), `latency_ms`, `interrupted` on completion |
| `docs_assistant_error` | `code` |
| `docs_assistant_feedback` | `message_id`, `value` (`up` or `down`) |

Question and query events contain visitor input. They follow the site's existing
PostHog configuration and consent behavior. Assistant events include
`conversation_id`, `$ai_session_id`, and `attempt_id`. Once a trace is available,
latency, source-click and feedback events also include `trace_id` and
`$ai_trace_id`. Question events precede trace creation; join them by `attempt_id`.
Feedback uses the IDs stored on the rated answer, including after navigation.
