/**
 * register-webhook.js
 * -------------------
 * Run this ONCE to patch your Bolna agent with your server's webhook URL.
 * Bolna will then POST call data to that URL whenever a call ends.
 *
 * Usage:
 *   node scripts/register-webhook.js
 */

const axios = require("axios");
require("dotenv").config();

const BOLNA_API_KEY = process.env.BOLNA_API_KEY;
const AGENT_ID = process.env.BOLNA_AGENT_ID;
const WEBHOOK_URL = process.env.PUBLIC_WEBHOOK_URL; // e.g. https://yourserver.com/webhook/bolna

if (!BOLNA_API_KEY || !AGENT_ID || !WEBHOOK_URL) {
  console.error(
    "Missing env vars. Ensure BOLNA_API_KEY, BOLNA_AGENT_ID, and PUBLIC_WEBHOOK_URL are set in .env"
  );
  process.exit(1);
}

async function registerWebhook() {
  console.log(`\nRegistering webhook for agent: ${AGENT_ID}`);
  console.log(`   Webhook URL: ${WEBHOOK_URL}\n`);

  try {
    const response = await axios.patch(
      `https://api.bolna.ai/v2/agent/${AGENT_ID}`,
      {
        agent_config: {
          webhook_url: WEBHOOK_URL,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${BOLNA_API_KEY}`,
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data?.state === "updated" || response.data?.message === "success") {
      console.log("Webhook registered successfully!");
      console.log("   Response:", JSON.stringify(response.data, null, 2));
    } else {
      console.log("Unexpected response:", JSON.stringify(response.data, null, 2));
    }
  } catch (err) {
    console.error(
      "Failed to register webhook:",
      err.response?.data ?? err.message
    );
    process.exit(1);
  }
}

registerWebhook();
