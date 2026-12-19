# Analytics report

## Baseline (verified)
There was **no tracking installed**: no GA4, no Google Tag Manager, no Microsoft Clarity, no Search Console verification tag found in any page. Anything shown in a GA4 or Clarity account for this domain today would be empty. (Search Console can be verified by DNS instead of a tag, so check that account separately: **needs account access**.)

## What I built
`analytics.js` (loaded on all pages). **It does nothing until you paste your IDs** at the top of the file:
```
var CFG = { ga4: '', clarity: '' };
```
Once an ID is set, a small consent bar appears. GA4/Clarity load **only after "Accept"**. No names, phone numbers, emails or message text are ever sent. Google signals and ad personalisation are off.

## Events
| Your goal | How it is measured | Tested |
|---|---|---|
| Visitors, sessions, countries, traffic sources, organic/paid/referral/social, UTM campaigns | Built into GA4 (page views are automatic; UTM tags in links are read automatically) | Not testable without an account |
| Service page visits | `service_view` (service id) when a service block is on screen | Yes |
| Portfolio engagement | `case_study_open` (project name) and `film_play` | `case_study_open` yes; `film_play` not browser-tested |
| WhatsApp clicks | `whatsapp_click` (+ location on page) | Yes |
| Email clicks | `email_click` | Yes |
| Phone clicks | `phone_click` (no phone links exist today) | Code only |
| Form / consultation requests | `enquiry_started` (+ method) | Yes. Tested with fake text; the name, property and message did not appear in any event |
| Confirmed lead / conversion rate | **Not possible yet.** The form opens WhatsApp or email, so the site can't know the message was sent | See below |

## Important limitation: "successful enquiry"
You asked that enquiries are counted only after real submission success. With the current form that can't be known. Every form event is therefore named `enquiry_started`, and I deliberately did **not** name anything `generate_lead`. Two honest options: (a) treat WhatsApp/email clicks and `enquiry_started` as "intent" and compare against real replies, or (b) move to a form service so success can be confirmed, then fire `generate_lead` only on success.

## To switch on (needs you)
1. Create a GA4 property and copy its Measurement ID (`G-…`). Create a Clarity project and copy its ID.
2. Paste them into `analytics.js`, then test with GA4 DebugView / Realtime. I couldn't do this part: **needs account access**.
3. In GA4, mark `enquiry_started`, `whatsapp_click`, `email_click` as key events.
4. Search Console: add the property (DNS verification) and submit `https://stillandstay.in/sitemap.xml`.
