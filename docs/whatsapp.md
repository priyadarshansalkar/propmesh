# Web / WhatsApp channel design
One normalized message {channel, trusted broker, session, provider_message_id, text|action|media, timestamp}; verify raw Meta signature and sender mapping, test recipients only. One semantic response; code creates opaque action grants and renderer selects format. WA up to 3 reply buttons (titles <=20 chars), list 1–10 rows (row title <=24, description <=72, list button <=20), plain text for open questions; validate actual API constraints before integration. Text input equivalents; A/B/C scoped only. Media upload authorized private bytes, no raw Blob URL. Customer/owner initiated, 24h from last inbound, consent/STOP/window check at actual send. No templates, proactive broker WA, personal number registration. Agent portal notification center. Single test sender maps to configured broker; no user-supplied broker identity. Simulator clearly labelled, uses same renderer, mock adapters; do not send real WA in tests. If no durable queue, do not deploy live webhook processing.

| Event | Web | WhatsApp example |
|---|---|---|
| persona unclear | chips | "How can I help?" [Find a home] [List my property] |
| area missing | dropdown | "Which KL area?" Choose area list 8 seed areas + Other KL area |
| typo | confirm | "Did you mean Bangsar?" [Yes] [No] |
| optional budget/beds missing | inputs/chips | "Monthly budget and bedrooms? e.g. RM 1,500, 1 bed." [Show all] |
| exact results | grid + summary | "3 matches" list A/B/C + Refine search (authorized facts only) |
| relaxed | labelled cards | "No exact match. A: RM300 over budget; B: one fewer bed." list actual results |
| partner pending | coarse card | "A partner listing may match; waiting for approval." No title/photo/id/contact |
| both approved | authorized card | list authorized property + detail option; recheck permission |
| none | empty state | "No options in TTDI." [Change area] [Notify me] [Not now] |
| detail | detail page | authorized image + text, [I'm interested] [Other properties] [Refine search] |
| follow-up | plain text | grounded answer, straight-line sample distance or unknown |
| interest | action | "Request viewing?" [Request viewing] [Not now] |
| preferred slots | date picker | list actual/proposed slots; [Another date] row; no confirmed claim |
| confirm request | modal | "Requested time ..." [Confirm request] [Change time] [Not now] |
| pending verify | OTP form | signed WA identity + consent if eligible; otherwise pending verification |
| viewing update | status | "Request submitted; pending confirmation" / confirmed only after state transition |
| owner description | input | "Describe your property in KL" plain text |
| missing attribute | form | "How many bathrooms and which direction?" plain text |
| availability | date | [Immediately] [Next month] [Specific date] |
| photos | upload | "Send living room, bedroom, kitchen, bathroom photos." [Finished uploading] |
| review | editable draft | authorized summary [Submit for review] [Edit details] [Save draft] |
| STOP, unsupported, abuse | static | no model, no controls for unsupported/blocked; preserve state |

Troubleshooting no reply: verify recipient allowlist, receiving number mapping, inbound signature and dedupe, durable queue status, gateway STOP/rate/language, model/tool validation, renderer constraints, 24h service window and Graph error.code/fbtrace_id (redacted). Never bypass closed window. Mock delivery in simulator; keep portal status on blocked send.
