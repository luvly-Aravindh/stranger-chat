# Stranger Chat

Talk to someone new. **Stranger Chat** is an anonymous, real-time, one-to-one chat app: press
**Start Chat** and you are instantly paired with a random stranger who is waiting. No account, no
name, no email.

- **Frontend:** React 19 + Vite + Tailwind CSS v4, deployed to **Vercel**
- **Backend:** Node.js + Express + Socket.IO, deployed to a host that supports long-lived
  WebSocket connections (Render, Railway, Fly.io, a VPS…)
- **Database:** MongoDB, used **only** to store abuse reports

```text
User Browser
      │
      ▼
Vercel ── React frontend (static)
      │
      │ Socket.IO (WebSocket)
      ▼
Node.js backend (Render / Railway / Fly.io)
      │
      ▼
MongoDB Atlas (reports only)
```

> Vercel serverless functions cannot hold a persistent Socket.IO server, so the backend is a
> separate, independently deployable app.

---

## Features

- **Random matchmaking.** First-come, first-served queue. You are never matched with yourself,
  and duplicate requests are ignored.
- **Real-time messaging.** Messages appear instantly, with timestamps and auto-scroll. Enter
  sends; Shift + Enter adds a new line. Length is limited and content is sanitised.
- **Typing indicator.** Debounced: one `typing` event when you start, one `stop_typing` after a
  pause.
- **Next Stranger.** Leaves the chat, notifies the other person, clears the messages, and puts you
  back in the queue. Two people who skip each other at the same moment aren't re-paired straight
  away.
- **Disconnect handling.** Closing the tab, losing signal, or leaving all end the chat for the
  stranger. The server cleans up the queue, the room and the user state.
- **Report & Block.** Reports are saved to MongoDB. A blocked user is never matched with you again
  for the rest of your session.
- **Anonymous identities.** Each connection gets an internal temporary ID (`anonymous_8f32a1`)
  that is never shared, and a public name like *Anonymous Fox*.
- **Safety & security.** CORS and WebSocket origin checks, payload validation, rate limiting, a
  per-IP connection cap, a small message size limit, and no stack traces sent to clients.
- **Responsive UI.** Dark glassmorphism design. Works on desktop, tablet, Android and iPhone, and
  the on-screen keyboard doesn't break the layout.
- **SEO.** Title, description, Open Graph and Twitter tags, a favicon, and semantic HTML.

## Tech stack

| Layer     | Technology                                                                    |
| --------- | ----------------------------------------------------------------------------- |
| Frontend  | React 19, Vite, Tailwind CSS v4, React Router 7, Lucide React, Socket.IO client |
| Backend   | Node.js ≥ 20, Express 5, Socket.IO 4, Helmet, express-rate-limit              |
| Database  | MongoDB + Mongoose (reports only)                                             |
| Testing   | Node's built-in test runner (`node --test`) + Socket.IO client                |

## Folder structure

```text
Stranger-chat/
├── client/                      # React app (deploy to Vercel)
│   ├── public/                  # favicon.svg, og-image.svg
│   ├── src/
│   │   ├── components/          # Navbar, ChatWindow, MessageBubble, MessageInput, TypingIndicator,
│   │   │                        # MatchStatus, SafetyNotice, ReportModal, LoadingScreen, ErrorScreen,
│   │   │                        # ChatEndedBar, OptionsMenu, Toast
│   │   ├── context/ChatContext.jsx   # chat state machine + all Socket.IO event handling
│   │   ├── hooks/               # useSocket, useServerStatus, useViewportHeight
│   │   ├── pages/               # Home, Chat, NotFound
│   │   ├── services/socket.js   # single shared Socket.IO client
│   │   ├── utils/helpers.js
│   │   ├── App.jsx · main.jsx · index.css
│   ├── index.html               # SEO / Open Graph tags
│   ├── vercel.json              # SPA rewrites so /chat works on refresh
│   └── .env.example
│
├── server/                      # Node.js backend (deploy to Render/Railway/Fly)
│   ├── src/
│   │   ├── config/              # env.js, database.js
│   │   ├── controllers/         # reportController.js, statsController.js
│   │   ├── middleware/          # requireAdmin.js, errorHandler.js
│   │   ├── models/Report.js
│   │   ├── routes/reportRoutes.js
│   │   ├── services/            # matchmaking.js (queue + rooms), reportService.js
│   │   ├── socket/chatSocket.js # Socket.IO event wiring
│   │   ├── utils/               # constants, validation, rateLimiter, identity
│   │   ├── app.js               # Express app
│   │   └── server.js            # HTTP + Socket.IO entry point
│   ├── test/                    # matchmaking unit tests + socket integration tests
│   └── .env.example
│
├── render.yaml                  # optional Render Blueprint for the backend
├── package.json                 # convenience scripts for running both apps
└── README.md
```

---

## Installation

Requirements: **Node.js 20+** and npm.

```bash
git clone https://github.com/<your-username>/stranger-chat.git
cd stranger-chat
npm run install:all
```

`install:all` installs the root tooling and then the `server/` and `client/` dependencies
separately. The two apps stay independent.

## Environment variables

Copy each example file and fill in your own values. **Never commit `.env` files.** They are
already in `.gitignore`.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Backend: `server/.env`

| Variable                 | Required | Description                                                                                         |
| ------------------------ | -------- | --------------------------------------------------------------------------------------------------- |
| `PORT`                   | no       | Port to listen on. Default `5000`. Hosting platforms usually set this for you.                      |
| `CLIENT_URL`             | yes      | Allowed frontend origin(s), comma-separated, no trailing slash. Example: `https://stranger-chat.vercel.app,http://localhost:5173` |
| `MONGODB_URI`            | no\*     | MongoDB connection string. Without it the chat still works, but reports are not saved.             |
| `NODE_ENV`               | no       | `production` in production.                                                                         |
| `TRUST_PROXY`            | prod     | Set to `true` behind a reverse proxy (Render, Railway, Fly, Nginx) so per-IP limits see real client IPs. |
| `ADMIN_API_KEY`          | no       | A long random string. Enables `GET /api/reports` for moderators.                                    |
| `MAX_CONNECTIONS_PER_IP` | no       | Simultaneous sockets per IP. Default `5`.                                                           |
| `MATCH_TIMEOUT_MS`       | no       | How long a search lasts before giving up. Default `120000` (2 minutes).                             |

\* Required if you want reports to be persisted.

### Frontend: `client/.env`

| Variable          | Description                                                                 |
| ----------------- | --------------------------------------------------------------------------- |
| `VITE_SOCKET_URL` | Backend URL, no trailing slash. Local: `http://localhost:5000`. Production: `https://your-backend.onrender.com` |

> Anything prefixed with `VITE_` is embedded in the public JavaScript bundle. Only put public
> values there, never secrets.

## Local development

Run both apps with one command from the project root:

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000 (health check at `/health`)

Or run them separately in two terminals.

### Backend setup

```bash
cd server
npm install
cp .env.example .env     # then edit values
npm run dev              # auto-restarts on file changes (node --watch)
```

### Frontend setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

### Trying it out locally

1. Open http://localhost:5173 in **two browser windows**. Use a normal window and a private one,
   or two different browsers.
2. Click **Start Chat** in both. They are matched within a second.
3. Type in one window and watch the typing indicator and the message appear in the other.
4. Try **Next**, closing a tab, **Report** and **Block User** from the ⋮ menu.

A third window lets you test Next properly: the person who skips is paired with whoever is
waiting.

### Tests and linting

```bash
npm test         # 23 server tests: matchmaking unit tests + real Socket.IO integration tests
npm run lint     # ESLint for the client (includes React hooks rules)
npm run build    # production build of the client
```

---

## Socket.IO events

All events are validated on the server. Unknown events are rejected with an `error` event. Events
that accept an acknowledgement callback reply with `{ ok: true, … }` or
`{ ok: false, error: { code, message } }`.

### Client → Server

| Event           | Payload                                                        | Ack | Description                                                                                  |
| --------------- | -------------------------------------------------------------- | --- | -------------------------------------------------------------------------------------------- |
| `find_stranger` | –                                                              | –   | Join the matchmaking queue. Repeated calls while searching are ignored.                     |
| `send_message`  | `{ text: string }` (1–1000 chars)                              | ✅  | Send a message to the current stranger. The ack returns the stored `{ id, text, timestamp }`. |
| `typing`        | –                                                              | –   | You started typing. The client sends this once per burst, not per keystroke.                |
| `stop_typing`   | –                                                              | –   | You stopped typing (sent after 1.5 s idle, on send, or on blur).                            |
| `next_stranger` | –                                                              | –   | End the current chat (if any) and search again.                                             |
| `report_user`   | `{ reason: 'harassment' \| 'spam' \| 'inappropriate' \| 'other' }` | ✅  | Report the current or most recent stranger. Saved to MongoDB, once per person per session. |
| `block_user`    | –                                                              | ✅  | Block the current or most recent stranger for the session and end the chat.                 |
| `leave_chat`    | –                                                              | –   | Stop searching or leave the current chat.                                                   |

### Server → Client

| Event                   | Payload                                                     | Description                                                                         |
| ----------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `searching`             | –                                                           | You are in the queue.                                                               |
| `matched`               | `{ strangerName, yourName, startedAt }`                     | You are connected. Only public display names are sent, never internal or socket IDs. |
| `receive_message`       | `{ id, text, timestamp }`                                   | A message from the stranger.                                                        |
| `stranger_typing`       | –                                                           | The stranger started typing.                                                        |
| `stranger_stop_typing`  | –                                                           | The stranger stopped typing.                                                        |
| `stranger_disconnected` | `{ reason: 'next' \| 'left' \| 'disconnected' }`            | The stranger left. A blocked user only sees `left`.                                 |
| `chat_ended`            | `{ reason: 'left' \| 'blocked' }`                           | Confirms that **you** ended the chat.                                               |
| `error`                 | `{ code, message }`                                         | A user-friendly error. See the codes below.                                         |

**Error codes:** `INVALID_EVENT`, `INVALID_MESSAGE`, `EMPTY_MESSAGE`,
`MESSAGE_TOO_LONG`, `NOT_IN_CHAT`, `ALREADY_CHATTING`, `NO_TARGET`, `INVALID_REASON`,
`RATE_LIMITED`, `MATCH_TIMEOUT`, `REPORTS_UNAVAILABLE`, `SERVER_ERROR`.

If a connection is refused, the client receives `connect_error` with the message
`TOO_MANY_CONNECTIONS`.

### REST endpoints

| Method | Path           | Description                                                                        |
| ------ | -------------- | ---------------------------------------------------------------------------------- |
| GET    | `/health`      | `{ status, database }`, used for host health checks.                              |
| GET    | `/api/stats`   | `{ online, waiting }`, shown on the home page.                                    |
| GET    | `/api/reports` | Moderator only: `Authorization: Bearer <ADMIN_API_KEY>`. Returns 404 when no key is set. |

## How matchmaking works

`server/src/services/matchmaking.js` holds all state in memory:

- **`users`**: anonymous ID → `{ status: idle | searching | chatting, roomId, blocked, lastPartner, … }`
- **`queue`**: an insertion-ordered `Set` of waiting user IDs (FIFO, no duplicates)
- **`rooms`**: room ID (`crypto.randomUUID()`) → the two members

Every method is **synchronous**. Node.js processes one socket event at a time, so each operation
finishes before the next starts. That is what makes double clicks, simultaneous "Next" presses and
disconnects during matching race-free in a single process. The service knows nothing about
Socket.IO: it returns what changed, and `socket/chatSocket.js` decides who to notify.

A background sweep runs every 3 seconds. It pairs users whose 15-second "recent partner" cooldown
has expired, and times out searches that have waited longer than `MATCH_TIMEOUT_MS`.

### Scaling beyond one server

The in-memory queue works for a **single backend instance**, which handles thousands of concurrent
users. To run several instances behind a load balancer:

1. Move the queue, user state and rooms to **Redis**. Use atomic operations or Lua scripts for
   "pop a compatible partner", and keep blocked lists in Redis sets with a TTL.
2. Add the **`@socket.io/redis-adapter`** so `io.to(room).emit()` reaches sockets on other
   instances.
3. Enable sticky sessions if you allow the HTTP long-polling transport.

## MongoDB setup

MongoDB stores **only reports**:
`{ reporterId, reportedUserId, reason, createdAt }`.

- The IDs are temporary anonymous session IDs. No IP addresses, names or messages are stored.
- Reports **expire automatically after 90 days** through a TTL index.
- Chat messages are **never** stored. They only pass through server memory on their way to the
  stranger.

To set up MongoDB Atlas (free tier):

1. Create a free cluster at https://www.mongodb.com/atlas.
2. Under **Database Access**, create a database user with a strong password.
3. Under **Network Access**, allow your backend host's IPs. Use `0.0.0.0/0` only if your host has
   no static IPs, and only together with a strong password.
4. Click **Connect → Drivers** and copy the connection string into `MONGODB_URI`. Add a database
   name, for example `…mongodb.net/stranger-chat?retryWrites=true&w=majority`.

If MongoDB is down or not configured, the chat keeps working. Users get a friendly "Reports are
temporarily unavailable" message, and the server retries the connection every 30 seconds.

To read reports as a moderator:

```bash
curl -H "Authorization: Bearer $ADMIN_API_KEY" https://your-backend.onrender.com/api/reports
```

---

## Deployment

Deploy the **backend first**, because the frontend needs its URL.

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<your-username>/stranger-chat.git
git push -u origin main
```

### 2. Deploy the backend (Render)

**Option A: Blueprint.** In Render, go to **New → Blueprint**, pick your repo, and Render reads
`render.yaml`. Enter the secret values when prompted.

**Option B: manual.** Go to **New → Web Service** and connect your repo:

| Setting           | Value                                                            |
| ----------------- | ---------------------------------------------------------------- |
| Root Directory    | `server`                                                         |
| Runtime           | Node                                                             |
| Build Command     | `npm ci --omit=dev`                                              |
| Start Command     | `npm start`                                                      |
| Health Check Path | `/health`                                                        |
| Env vars          | `NODE_ENV=production`, `TRUST_PROXY=true`, `CLIENT_URL`, `MONGODB_URI`, `ADMIN_API_KEY` (optional) |

Set `CLIENT_URL` to your Vercel URL once you have it, then redeploy. Check that
`https://<your-service>.onrender.com/health` returns `{"status":"ok",…}`.

> Render's free plan sleeps after about 15 minutes without traffic. The first visit afterwards
> takes 30–60 seconds while it wakes up, and the client retries automatically during that time.
> Use a paid instance for a real launch.

**Railway / Fly.io / VPS** work the same way. Run `npm start` in `server/`, set the same env vars,
and enable `TRUST_PROXY=true` behind their proxy. On a VPS, put Nginx in front with WebSocket
upgrade headers (`proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`).

### 3. Deploy the frontend (Vercel)

1. On Vercel, go to **Add New → Project** and import the GitHub repo.
2. Set **Root Directory** to `client`. Vercel detects **Vite** automatically:
   - Build command: `npm run build`
   - Output directory: `dist`
3. Under **Environment Variables**, add `VITE_SOCKET_URL=https://<your-service>.onrender.com`
   (no trailing slash).
4. Click **Deploy**.
5. Copy the production URL (for example `https://stranger-chat.vercel.app`) into the backend's
   `CLIENT_URL`, then redeploy the backend.

#### Vercel configuration

`client/vercel.json` rewrites every path to `index.html`, so client-side routes like `/chat` still
work when the page is refreshed or opened from a link:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

Static files in `dist/` are served before rewrites are applied, so assets are unaffected.

> `VITE_*` variables are baked in **at build time**. After changing `VITE_SOCKET_URL`, redeploy the
> frontend.

### Production checklist

- [ ] `CLIENT_URL` on the backend exactly matches the Vercel URL (scheme included, no trailing slash)
- [ ] `VITE_SOCKET_URL` on Vercel points to the backend over `https://`
- [ ] `TRUST_PROXY=true` on the backend host (otherwise every user shares the proxy's IP limit)
- [ ] `MONGODB_URI` set, and the Atlas network access allows the backend
- [ ] `ADMIN_API_KEY` is a long random value, if set
- [ ] Replace `public/og-image.svg` with a 1200×630 **PNG** for the best link previews (most social
      networks do not render SVG previews), and update the `og:image` tag in `index.html` to an
      absolute URL

---

## Troubleshooting

| Problem                                         | Fix                                                                                                         |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Home page shows **"Server unavailable"**        | The backend isn't running or `VITE_SOCKET_URL` is wrong. Open `<backend>/health` in a browser.               |
| Chat stuck on **"Connecting…"** in production   | The `CLIENT_URL` origin doesn't match. Check for `https`, trailing slashes and preview vs. production domains. |
| Works locally, fails on Vercel                  | `VITE_SOCKET_URL` was missing at build time. Set it and **redeploy**.                                        |
| **404** when refreshing `/chat` on Vercel       | `client/vercel.json` is missing, or Root Directory isn't set to `client`.                                   |
| "Too many chats are open from your network"     | More than `MAX_CONNECTIONS_PER_IP` tabs are open. In production, make sure `TRUST_PROXY=true`.              |
| Two of my own tabs get matched together         | Expected: each tab is an independent anonymous user. Open a third tab to test "Next".                        |
| Reports say "temporarily unavailable"           | `MONGODB_URI` isn't set or Atlas is blocking the backend IP. Check `/health` → `database`.                   |
| First connection takes about a minute           | Render free instance waking from sleep (see above).                                                          |
| Vercel preview deployments can't connect        | Add the preview URL to `CLIENT_URL` (comma-separated).                                                       |
| Port 5000 already in use (macOS AirPlay)        | Set `PORT=5001` in `server/.env` and `VITE_SOCKET_URL=http://localhost:5001`.                                |

## Safety notice

Stranger Chat connects people anonymously. Conversations are not monitored in real time and messages
are not stored. Never share your password, phone number, address, financial information, or other
private information. If someone makes you uncomfortable, leave the chat, block them, and report
them. Use it responsibly. It is intended for adults (18+).
