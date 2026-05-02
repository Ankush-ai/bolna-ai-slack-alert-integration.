/**
 * Bolna → Slack Integration Server
 * ---------------------------------
 * Listens for Bolna post-call webhooks and forwards
 * id, agent_id, duration, and transcript to Slack.
 */

const express = require("express");
const axios = require("axios");
const path = require("path");

// Explicitly load .env from the project root (one level up from src/)
const result = require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

if (result.error) {
  console.warn("Warning: Could not find or read .env file. Checking system environment variables...");
}

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

if (!SLACK_WEBHOOK_URL) {
  console.error("Error: SLACK_WEBHOOK_URL is not set in .env");
  process.exit(1);
}

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return "N/A";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function truncateTranscript(transcript, maxLength = 2500) {
  if (!transcript) return "_No transcript available_";
  if (transcript.length <= maxLength) return transcript;
  return transcript.substring(0, maxLength) + "\n\n_...transcript truncated_";
}

function buildSlackMessage(callData) {
  const {
    id,
    agent_id,
    status,
    transcript,
    conversation_time,
    telephony_data,
    created_at,
  } = callData;

  const durationSecs =
    telephony_data?.duration ?? conversation_time ?? null;

  return {
    blocks: [
      {
        type: "header",
        text: {
          type: "plain_text",
          text: `Bolna Call Ended — ${status?.toUpperCase() ?? "UNKNOWN"}`,
          emoji: true,
        },
      },
      {
        type: "divider",
      },
      {
        type: "section",
        fields: [
          {
            type: "mrkdwn",
            text: `*Call ID (Execution ID):*\n\`${id ?? "N/A"}\``,
          },
          {
            type: "mrkdwn",
            text: `*Agent ID:*\n\`${agent_id ?? "N/A"}\``,
          },
          {
            type: "mrkdwn",
            text: `*Duration:*\n${formatDuration(durationSecs)} (${durationSecs ?? "N/A"} sec)`,
          },
          {
            type: "mrkdwn",
            text: `*Timestamp:*\n${created_at ? new Date(created_at).toLocaleString() : "N/A"}`,
          },
        ],
      },
      ...(telephony_data
        ? [
            {
              type: "section",
              fields: [
                {
                  type: "mrkdwn",
                  text: `*From:*\n${telephony_data.from_number ?? "N/A"}`,
                },
                {
                  type: "mrkdwn",
                  text: `*To:*\n${telephony_data.to_number ?? "N/A"}`,
                },
                {
                  type: "mrkdwn",
                  text: `*Call Type:*\n${telephony_data.call_type ?? "N/A"}`,
                },
                {
                  type: "mrkdwn",
                  text: `*Hangup By:*\n${telephony_data.hangup_by ?? "N/A"}`,
                },
              ],
            },
          ]
        : []),
      {
        type: "divider",
      },
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*Transcript:*\n\`\`\`${truncateTranscript(transcript)}\`\`\``,
        },
      },
      ...(telephony_data?.recording_url
        ? [
            {
              type: "actions",
              elements: [
                {
                  type: "button",
                  text: {
                    type: "plain_text",
                    text: "Listen to Recording",
                    emoji: true,
                  },
                  url: telephony_data.recording_url,
                  action_id: "listen_recording",
                },
              ],
            },
          ]
        : []),
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Bolna Voice AI Integration | Triggered at ${new Date().toISOString()}`,
          },
        ],
      },
    ],
  };
}

async function sendSlackAlert(callData) {
  const message = buildSlackMessage(callData);

  const response = await axios.post(SLACK_WEBHOOK_URL, message, {
    headers: { "Content-Type": "application/json" },
  });

  if (response.status !== 200 || response.data !== "ok") {
    throw new Error(`Slack responded with: ${response.status} — ${response.data}`);
  }

  return true;
}

app.post("/webhook/bolna", async (req, res) => {
  const callData = req.body;

  console.log(
    "\nBolna webhook received:",
    JSON.stringify(callData, null, 2)
  );

  // Bolna sends the webhook for all status changes.
  // We only send Slack alerts when the call has truly ended.
  const terminalStatuses = [
    "completed",
    "failed",
    "no-answer",
    "busy",
    "canceled",
    "call-disconnected",
    "error",
    "stopped",
    "balance-low",
  ];

  if (!terminalStatuses.includes(callData.status)) {
    console.log(`Ignoring non-terminal status: ${callData.status}`);
    return res.status(200).json({ message: "Status not terminal, skipped." });
  }

  try {
    await sendSlackAlert(callData);
    console.log(`Slack alert sent for call: ${callData.id}`);
    return res.status(200).json({ message: "Slack alert sent successfully." });
  } catch (err) {
    console.error("Failed to send Slack alert:", err.message);
    // Still return 200 to Bolna so it doesn't keep retrying the webhook
    return res
      .status(200)
      .json({ message: "Webhook received, but Slack delivery failed." });
  }
});

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "bolna-slack-integration",
    timestamp: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`\nBolna-Slack integration server running on port ${PORT}`);
  console.log(`   Webhook endpoint: POST http://localhost:${PORT}/webhook/bolna`);
  console.log(`   Health check:     GET  http://localhost:${PORT}/health\n`);
});

module.exports = app;
