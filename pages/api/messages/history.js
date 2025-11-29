import { connectDB } from "../../../lib/mongodb";
import Message from "../../../models/Message";

export default async function handler(req, res) {
  await connectDB();

  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { sender, receiver } = req.body;

  // Validate input
  if (!sender || !receiver) {
    return res.status(400).json({ error: "Both sender and receiver required" });
  }

  try {
    // Find conversation both ways
    const chats = await Message.find({
      $or: [
        { sender, receiver },
        { sender: receiver, receiver: sender }
      ]
    }).sort({ timestamp: 1 }); // Sort oldest → newest

    return res.status(200).json(chats);

  } catch (error) {
    console.error("History API Error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
}
