/**
 * test-slack.js
 * -------------
 * Sends a mock Bolna call payload to your own webhook endpoint
 * to verify the Slack integration is working — without needing a real call.
 *
 * Usage:
 *   node scripts/test-slack.js
 */

const axios = require("axios");
require("dotenv").config();

const LOCAL_WEBHOOK = `http://localhost:${process.env.PORT || 3000}/webhook/bolna`;

const mockCallPayload = {
  id: "4c06b4d1-4096-4561-919a-4f94539c8d4a",
  agent_id: "d311e737-70e6-4075-bef6-c0ef3a7026b4",
  status: "completed",
  conversation_time: 87,
  total_cost: 12.5,
  transcript:
    "Agent: Hello! How can I assist you today?\n" +
    "User: Hi, I wanted to know about your pricing.\n" +
    "Agent: Sure! Our plans start at $29 per month. Would you like more details?\n" +
    "User: Yes, what's included in the basic plan?\n" +
    "Agent: The basic plan includes up to 100 calls per month, full transcription, and email support.\n" +
    "User: That sounds good. I'll think about it.\n" +
    "Agent: Of course! Feel free to reach out anytime. Have a great day!\n" +
    "User: Thank you, bye!\n" +
    "Agent: Goodbye!",
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  telephony_data: {
    duration: 92,
    to_number: "+917307003199",
    from_number: "+19876543007",
    recording_url:
      "https://bolna-call-recordings.s3.us-east-1.amazonaws.com/sample-recording.mp3",
    call_type: "outbound",
    provider: "twilio",
    hangup_by: "Caller",
    hangup_reason: "Normal Hangup",
    hangup_provider_code: 4000,
  },
};

async function testSlack() {
  console.log(`\nSending mock call payload to: ${LOCAL_WEBHOOK}\n`);

  try {
    const response = await axios.post(LOCAL_WEBHOOK, mockCallPayload, {
      headers: { "Content-Type": "application/json" },
    });
    console.log("Webhook accepted:", response.data);
    console.log("\nCheck your Slack channel for the alert!");
  } catch (err) {
    console.error(
      "Request failed:",
      err.response?.data ?? err.message
    );
    console.log(
      "\nMake sure the server is running: npm start"
    );
  }
}

testSlack();
