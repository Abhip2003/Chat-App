import { Server } from "socket.io";
import Message from "../../models/Message";
import { connectDB } from "../../lib/mongodb";

const users = {};

export default async function handler(req, res) {
  if (!res.socket.server.io) {
    await connectDB();

    const io = new Server(res.socket.server, {
      path: "/api/socket_io",
    });

    res.socket.server.io = io;

    io.on("connection", (socket) => {

      socket.on("register_user", (username) => {
        users[username] = socket.id;
      });

      socket.on("send_message", async (msg) => {
        const { sender, receiver, text } = msg;

        // Store message
        await Message.create({
          sender,
          receiver,
          text,
          timestamp: new Date(),
        });

        // Deliver to receiver
        if (users[receiver]) {
          io.to(users[receiver]).emit("receive_message", msg);
        }
      });

    });
  }

  res.end();
}
