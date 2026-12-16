# Live video for API clients

## Problem

`/api/v1/*` only listed cameras. Third-party apps had no way to show live video: the UI's `/api/live/:cameraId`
needs the admin session, and a `<video>` element or a browser `fetch` can't be handed an API key without exposing
it. Relaying the stream through the client's own backend is not an option.

## Approach

- `POST /api/v1/cameras/:id/streams/live` (API key) returns `{ url, expiresAt }`. The URL carries a random
  single-use token bound to that camera, valid for 60 seconds.
- `GET /api/v1/cameras/:id/streams/live?token=…` needs no key. Redeeming deletes the token whether it matched or
  not. It serves the same fragmented MP4 as the UI route (`stream`, `transcode=h264`), through one shared
  `serveLive` in `src/http.ts`. It is registered before `requireApiKey` so the key middleware never sees it.
- A stream lasts until the player disconnects; the existing abort path stops ffmpeg and the NVR channel.
- `LiveStreams` (`src/services/live-streams.ts`) caps concurrent live streams across the server, UI included
  (`MAX_LIVE_STREAMS` in `src/index.ts`, currently 1). When full, both the POST and the GET answer `429`; the GET
  checks the cap before redeeming, so a `429` doesn't burn the token.
- `/api/v1/*` sends CORS headers (any origin; `X-Codec`, `X-Codec-String` exposed). Auth there is a bearer header,
  never a cookie, so allowing any origin exposes nothing.

Tokens live in memory: a restart drops unredeemed ones, which only costs the client a new POST.

## Key files

- `src/services/live-streams.ts` — tokens and the concurrency cap
- `src/http.ts` — `serveLive`, the token GET, CORS
- `src/api/routes.ts` — the POST route (typed in `WatchtowerApi`)
- `src/api/helpers.ts` — `liveLimitReached` (the shared 429)
