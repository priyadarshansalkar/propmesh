# Route ownership — frozen F02 baseline

The contract owner approved these 41 method assignments for `@propmesh/contracts@0.4.0`. Existing foundation dependencies still govern task branching. Every handler path below is relative to `apps/api/src/app`. Grouped methods share a file. The [route registry](../packages/contracts/src/routes.ts) maps each method to its path, access, schemas, and transport. F02 assigns files for the implementation tasks.

| Owner | Method and contract registry key | Handler file |
|---|---|---|
| B01 | `GET health` | `health/route.ts` |
| B01 | `GET ready` | `ready/route.ts` |
| B01 | `POST guestSession` | `api/auth/guest/session/route.ts` |
| B01 | `GET consoleCsrf` | `api/auth/console/csrf/route.ts` |
| B01 | `POST consoleLogin` | `api/auth/console/login/route.ts` |
| B01 | `POST consoleLogout` | `api/auth/console/logout/route.ts` |
| B04 | `POST chatMessage` | `api/chat/message/route.ts` |
| B04 | `GET chatUpdates` | `api/chat/updates/route.ts` |
| B02 | `GET renterState` | `api/renter/state/route.ts` |
| B02 | `POST renterFilters` | `api/renter/filters/route.ts` |
| B02 | `GET renterDetail` | `api/renter/properties/[detail_ref]/route.ts` |
| B02 | `GET renterPhoto` | `api/renter/properties/[detail_ref]/photos/[photo_ref]/route.ts` |
| B05 | `GET renterViewings`, `POST renterViewingCreate` | `api/renter/viewings/route.ts` |
| B05 | `POST otpChallenge` | `api/renter/otp/challenge/route.ts` |
| B05 | `POST otpVerify` | `api/renter/otp/verify/route.ts` |
| B06 | `GET inventory`, `POST inventoryCreate`, `PATCH inventoryUpdate` | `api/console/inventory/route.ts` |
| B06 | `GET inventoryPhoto` | `api/console/inventory/[detail_ref]/photos/[photo_ref]/route.ts` |
| B03 | `GET network` | `api/console/network/route.ts` |
| B03 | `GET shares` | `api/console/shares/route.ts` |
| B03 | `POST shareApprove` | `api/shares/[id]/approve/route.ts` |
| B03 | `POST shareDecline` | `api/shares/[id]/decline/route.ts` |
| B05 | `GET leads` | `api/console/leads/route.ts` |
| B05 | `GET consoleViewings` | `api/console/viewings/route.ts` |
| B05 | `POST consoleViewingAction` | `api/console/viewings/[id]/action/route.ts` |
| B06 | `GET drafts`, `POST draftCreate` | `api/console/listing-drafts/route.ts` |
| B06 | `GET draftGet`, `PATCH draftPatch` | `api/console/listing-drafts/[id]/route.ts` |
| B06 | `POST draftAction` | `api/console/listing-drafts/[id]/action/route.ts` |
| B06 | `POST draftUpload` | `api/console/listing-drafts/[id]/photos/route.ts` |
| B06 | `GET draftPhoto` | `api/console/listing-drafts/[id]/photos/[photo_ref]/route.ts` |
| B08 | `GET dashboard` | `api/console/dashboard/route.ts` |
| B08 | `GET notifications` | `api/notifications/route.ts` |
| B08 | `GET unreadCount` | `api/notifications/unread-count/route.ts` |
| B08 | `PATCH notificationRead` | `api/notifications/[id]/read/route.ts` |
| B08 | `PATCH notificationsReadAll` | `api/notifications/read-all/route.ts` |
| B07 | `GET waChallenge`, `POST waReceive` | `webhook/wa/route.ts` |

Backend owner coordinates composition. B04 owns durable conversation persistence and B07 passes authenticated normalized events into that boundary. B09 owns image-generation work separately. The API also owns opaque reference resolution and private-media authorization.
