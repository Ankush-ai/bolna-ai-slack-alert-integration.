/**
 * make-call.js
 * ------------
 * Initiates an outbound call using the Bolna API.
 * The call will use the agent defined in BOLNA_AGENT_ID.
 *
 * Usage:
 *   node scripts/make-call.js +919876543210
 *
 * Or set RECIPIENT_PHONE in .env and run:
 *   node scripts/make-call.js
 */

const axios = require("axios");
require("dotenv").config();

const BOLNA_API_KEY = process.env.BOLNA_API_KEY;
const AGENT_ID = process.env.BOLNA_AGENT_ID;
const FROM_PHONE = process.env.FROM_PHONE_NUMBER; // Optional: your Bolna number

// Recipient can be passed as CLI argument or via env
const RECIPIENT = process.argv[2] || process.env.RECIPIENT_PHONE;

if (!BOLNA_API_KEY || !AGENT_ID) {
  console.error("Missing BOLNA_API_KEY or BOLNA_AGENT_ID in .env");
  process.exit(1);
}

if (!RECIPIENT) {
  console.error(
    "No recipient phone number provided.\n" +
    "   Usage: node scripts/make-call.js +919876543210"
  );
  process.exit(1);
}

async function makeCall() {
  console.log(`\n Initiating call to: ${RECIPIENT}`);
  console.log(`   Agent ID: ${AGENT_ID}`);
  if (FROM_PHONE) console.log(`   From: ${FROM_PHONE}`);
  console.log("");

  const payload = {
    agent_id: AGENT_ID,
    recipient_phone_number: RECIPIENT,
    ...(FROM_PHONE ? { from_phone_number: FROM_PHONE } : {}),
  };

  try {
    const response = await axios.post("https://api.bolna.ai/call", payload, {
      headers: {
        Authorization: `Bearer ${BOLNA_API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    const { message, status, execution_id } = response.data;

    console.log("Call initiated!");
    console.log(`   Message:      ${message}`);
    console.log(`   Status:       ${status}`);
    console.log(`   Execution ID: ${execution_id}`);
    console.log("\nWhen the call ends, your Slack channel will receive an alert.");
  } catch (err) {
    console.error(
      "Failed to initiate call:",
      err.response?.data ?? err.message
    );
    process.exit(1);
  }
}

makeCall();
