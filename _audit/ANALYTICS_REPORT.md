# Analytics report

## Status in one line
Code is ready and tested locally with stand-in scripts. **Nothing is collecting real data, because no IDs exist yet. I have not verified any live GA4, Clarity or Search Console data.**

## Baseline (verified)
No tracking was installed: no GA4, GTM, Clarity or Search Console tag in any page. (Search Console can also be verified by DNS: **needs account access**.)

## What I need from you (I will not invent IDs)
| Item | What it looks like | Where to find it | Where it goes |
|---|---|---|---|
| GA4 Measurement ID | `G-XXXXXXXXXX` | analytics.google.com, Admin, Data streams, your web stream | `analytics.js`, line `var CFG = { ga4: '', clarity: '' };` |
| Clarity Project ID | about 10 letters and numbers | clarity.microsoft.com, project Settings, Overview | same line, `clarity:` |
| Search Console | either a DNS TXT record (needs your DNS access, no code) or a `<meta name="google-site-verification" content="...">` token | search.google.com/search-console, Add property | DNS, or tell me the token and I add the tag to `index.html` |

## How it behaves (verified in a browser with fake IDs)
- No IDs: does nothing at all (no banner, no network calls).
- IDs set: a consent bar appears; GA4 and Clarity load **only after Accept**. Decline loads nothing and is remembered.
- **Withdrawal bug fixed:** "Change my cookie choice" (privacy page, footer) reopens the bar with "Turn off analytics". Turning it off immediately disables GA, sends GA "denied", tells Clarity "denied" (which ends its session), deletes analytics cookies and reloads. Verified on the same page: no further events after withdrawal.
- UTM tags (`utm_source`, `utm_medium`, `utm_campaign`, ...) are kept when moving between pages and sent to Google. Every other URL parameter is removed from what Google sees; the referrer is reduced to the site name. Form text is never sent; the Clarity form area is masked.
- Duplicate protection: repeated rapid clicks or double submits count once; `film_play` once per video; `service_view` once per service.

## Events
| Your goal | Event | Browser-tested (fake IDs) |
|---|---|---|
| Visitors, sources, countries, UTM campaigns | Built into GA4 (page views automatic; UTM read from the URL) | Params verified in the outgoing request; reports need an account |
| Service views | `service_view` | Yes |
| Portfolio engagement | `case_study_open`, `film_play` | Yes |
| WhatsApp / email clicks | `whatsapp_click`, `email_click` | Yes |
| Phone clicks | `phone_click` | Code only (no phone links exist) |
| Enquiry started | `enquiry_started` (+ method) | Yes |
| Confirmed lead | Not possible: the form opens WhatsApp or email, so delivery is unknowable. I did not use `generate_lead` | See options below |

## GA4 settings to change once you have the property (avoids double counting)
1. Admin, Data streams, Enhanced measurement: turn **off** "Page changes based on browser history events" (the project overlay changes the URL hash) and "Outbound clicks" (we send our own WhatsApp/email events).
2. Mark `enquiry_started`, `whatsapp_click`, `email_click` as key events.
3. Keep Google signals and ad personalisation off (the code already requests this).
4. Clarity: Settings, Setup, cookie consent mode: choose the "consent v2" option if offered.
5. To check it works: add `?ga_debug=1` to your site URL, then open GA4 DebugView. Only then can "tracking works" be claimed.

## "Successful enquiry" limitation
Either treat WhatsApp/email clicks and `enquiry_started` as intent and compare with real replies, or move to a form service so success can be confirmed, then fire `generate_lead` only on success.
