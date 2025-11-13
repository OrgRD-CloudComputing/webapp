const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");

console.log("🟦 DEBUG: SNSClient initialization region =", process.env.AWS_REGION);

const snsClient = new SNSClient({ region: process.env.AWS_REGION });

async function publishToSns(topicArn, messageObj) {
  console.log("🟦 DEBUG: Entered publishToSns()");
  console.log("🟦 DEBUG: topicArn =", topicArn);
  console.log("🟦 DEBUG: messageObj =", messageObj);

  if (!topicArn) {
    console.error("🔴 ERROR: SNS_TOPIC_ARN is EMPTY or UNDEFINED!");
  }

  try {
    const params = {
      TopicArn: topicArn,
      Message: JSON.stringify(messageObj),
    };

    console.log("🟦 DEBUG: Publish params =", params);

    const response = await snsClient.send(new PublishCommand(params));

    console.log("🟩 SUCCESS: SNS published message:", response);

    return response;
  } catch (err) {
    console.error("🔴 SNS PUBLISH FAILED:", err);
  }
}

module.exports = publishToSns;
