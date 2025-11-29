import { connectDB } from "../../lib/mongodb";
import Message from "../../models/Message";

export default async function handler(req, res) {
  await connectDB();

  if (req.method === "POST") {
    const { sender, text } = req.body;

    if (!sender || !text) {
      return res.status(400).json({ error: "Invalid data" });
    }

    const msg = await Message.create({ sender, text });
    return res.status(201).json(msg);
  }

  if (req.method === "GET") {
    const messages = await Message.find().sort({ createdAt: 1 });
    return res.status(200).json(messages);
  }

  res.status(405).json({ message: "Method Not Allowed" });
}
