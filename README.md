# Bolna → Slack Integration

Sends a rich Slack alert whenever a Bolna Voice AI call ends, containing:
- `id` (Execution ID)
- `agent_id`
- `duration` (seconds + formatted mm:ss)
- `transcript`

---

## How It Works

```
[Bolna Call Ends]
       │
       ▼
[Bolna POSTs webhook]  →  [Your Express Server /webhook/bolna]
                                       │
                                       ▼
                          [Formats Slack Block Kit message]
                                       │
                                       ▼
                          [POST to Slack Incoming Webhook URL]
                                       │
                                       ▼
                             [Slack Channel Alert 🔔]
```

The key is the `webhook_url` field on the Bolna agent. Once set, Bolna automatically POSTs the full execution object to that URL every time a call ends — no polling required.

---

## Prerequisites

- Node.js 18+
- A [Bolna account](https://app.bolna.ai) with an API key
- A Slack workspace where you can create apps

---

## Setup (Step by Step)

### Step 1 — Clone / Download & Install

```bash
unzip bolna-slack-integration.zip
cd bolna-slack-integration
npm install
```

### Step 2 — Create a Slack Incoming Webhook

1. Go to https://api.slack.com/apps → **Create New App** → **From Scratch**
2. App Name: `Bolna Call Alerts` | Select your workspace → **Create App**
3. In the left sidebar: **Incoming Webhooks** → Toggle **ON**
4. Click **Add New Webhook to Workspace** → Pick a channel (e.g. `#bolna-calls`) → **Allow**
5. Copy the Webhook URL (it looks like `https://hooks.slack.com/services/T.../B.../...`)

### Step 3 — Configure Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and fill in:

| Variable | Value |
|---|---|
| `BOLNA_API_KEY` | From Bolna Dashboard → Settings → API Keys |
| `BOLNA_AGENT_ID` | Use `d311e737-70e6-4075-bef6-c0ef3a7026b4` (template) or your own |
| `SLACK_WEBHOOK_URL` | The URL copied from Step 2 |
| `PUBLIC_WEBHOOK_URL` | Your server's public URL + `/webhook/bolna` |
| `RECIPIENT_PHONE` | Your phone number in E.164 format (e.g. `+919876543210`) |

### Step 4 — Expose Your Local Server (Development Only)

Bolna needs to reach your server over the internet. Use [ngrok](https://ngrok.com):

```bash
# Install ngrok (one-time)
npm install -g ngrok

# In a new terminal, expose port 3000
ngrok http 3000
```

Copy the HTTPS URL shown (e.g. `https://abc123.ngrok-free.app`) and set in `.env`:

```
PUBLIC_WEBHOOK_URL=https://abc123.ngrok-free.app/webhook/bolna
```

### Step 5 — Start the Server

```bash
npm start
# or for auto-reload during development:
npm run dev
```

You should see:
```
🚀 Bolna-Slack integration server running on port 3000
   Webhook endpoint: POST http://localhost:3000/webhook/bolna
   Health check:     GET  http://localhost:3000/health
```

### Step 6 — Register the Webhook with Bolna

This patches your agent's `webhook_url` to point at your server.
**Run this once** (or re-run if your URL changes):

```bash
npm run register-webhook
```

Expected output:
```
🔗 Registering webhook for agent: d311e737-70e6-4075-bef6-c0ef3a7026b4
   Webhook URL: https://abc123.ngrok-free.app/webhook/bolna

✅ Webhook registered successfully!
```

### Step 7 — Test Without a Real Call

Send a mock payload to your local server to verify Slack delivery:

```bash
npm run test-slack
```

Check your Slack channel — you should see a formatted alert.

### Step 8 — Make a Real Call

```bash
npm run make-call +919876543210
# or set RECIPIENT_PHONE in .env and just run:
npm run make-call
```

When the call ends, the Slack alert will fire automatically. 🎉

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/webhook/bolna` | Receives Bolna post-call webhook |
| `GET` | `/health` | Health check |

---

## Slack Alert Preview

The alert shows:
- ✅ Status header with emoji
- Call ID and Agent ID
- Duration (formatted + raw seconds)
- Timestamp
- From/To phone numbers
- Call type and hangup reason
- Full transcript in a code block
- 🎧 "Listen to Recording" button (if recording URL present)

---

## Bolna APIs Used

| Purpose | API |
|---|---|
| Register webhook on agent | `PATCH /v2/agent/{agent_id}` |
| Initiate outbound call | `POST /call` |
| (Automatic) Receive call data | Bolna POSTs to your `webhook_url` |

---

## Production Deployment

For production, deploy to any Node.js host (Railway, Render, Fly.io, EC2, etc.) and:
1. Set all environment variables on the host
2. Update `PUBLIC_WEBHOOK_URL` in `.env` / host env vars to your production URL
3. Re-run `npm run register-webhook` with the production URL

---

## Troubleshooting

**No Slack alert received?**
- Check the server logs for `📥 Bolna webhook received`
- Verify `SLACK_WEBHOOK_URL` is correct and not expired
- Run `npm run test-slack` to isolate if the issue is Bolna→server or server→Slack

**Webhook not firing from Bolna?**
- Re-run `npm run register-webhook` to confirm the URL is set
- Confirm your ngrok/server URL is publicly accessible (`curl https://your-url/health`)
- Check Bolna dashboard for the agent's webhook_url field

**`duration` shows N/A?**
- `telephony_data.duration` is only populated for telephony calls (Twilio/Plivo)
- For web/socket calls, `conversation_time` is used as fallback
