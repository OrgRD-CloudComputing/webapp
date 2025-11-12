const { SNSClient, PublishCommand } = require("@aws-sdk/client-sns");

const snsClient = new SNSClient({ region: process.env.AWS_REGION });

async function publishToSns(topicArn, messageObj) {
  try {
    const params = {
      TopicArn: topicArn,
      Message: JSON.stringify(messageObj),
    };
    await snsClient.send(new PublishCommand(params));
    console.log("✅ SNS message published successfully");
  } catch (err) {
    console.error("❌ Error publishing to SNS:", err);
  }
}

module.exports = publishToSns;
