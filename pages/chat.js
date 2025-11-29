import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import io from "socket.io-client";
import { jwtDecode } from "jwt-decode";
import Cookies from "js-cookie";

let socket;

export default function Chat() {
  const [username, setUsername] = useState("");
  const [recipient, setRecipient] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [messages, setMessages] = useState([]);

  const messagesEndRef = useRef(null);
  const router = useRouter();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleLogout = () => {
    Cookies.remove("token");
    router.push("/");
  };

  async function loadHistory(current, other) {
    if (!current || !other) return;

    const res = await fetch("/api/messages/history", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sender: current, receiver: other }),
    });

    const data = await res.json();
    setMessages(data);
  }

  useEffect(() => {
    const token = Cookies.get("token");
    if (!token) {
      router.push("/");
      return;
    }

    try {
      const decoded = jwtDecode(token);
      setUsername(decoded.username);

      fetch("/api/socket");
      socket = io({ path: "/api/socket_io" });

      socket.emit("register_user", decoded.username);

      socket.on("receive_message", (message) => {
        setMessages((prev) => [...prev, message]);
      });
    } catch (e) {
      Cookies.remove("token");
      router.push("/");
    }

    return () => socket?.disconnect();
  }, []);

  useEffect(() => {
    if (username && recipient) loadHistory(username, recipient);
  }, [username, recipient]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !recipient) return;

    const msg = {
      sender: username,
      receiver: recipient,
      text: newMessage,
    };

    socket.emit("send_message", msg);
    setMessages((prev) => [...prev, msg]);
    setNewMessage("");
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">

      {/* Header */}
      <header className="flex justify-between items-center bg-white px-6 py-3 shadow">
        <h1 className="text-lg font-bold text-gray-800">Logged in as: {username}</h1>
        <button onClick={handleLogout}
          className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600">
          Logout
        </button>
      </header>

      {/* Main content */}
      <div className="flex flex-1 h-full">

        {/* Left Sidebar */}
        <div className="w-1/4 bg-gray-200 p-4 border-r">
          <h2 className="text-lg font-semibold mb-4 text-gray-700">Chat with:</h2>

          <input
            type="text"
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="Enter username"
            className="w-full p-2 border rounded text-gray-700 bg-white"
          />
        </div>

        {/* Right Chat Window */}
        <div className="flex-1 flex flex-col bg-white">

          {/* Receiver Title */}
          <div className="p-4 bg-gray-100 border-b text-xl font-semibold text-gray-800">
            {recipient ? `Chatting with: ${recipient}` : "Select a user to start chatting"}
          </div>

          {/* Chat messages */}
          <div className="flex-1 p-4 overflow-y-auto">
            {messages
              .filter(
                (msg) =>
                  (msg.sender === username && msg.receiver === recipient) ||
                  (msg.sender === recipient && msg.receiver === username)
              )
              .map((msg, index) => (
                <div
                  key={index}
                  className={`mb-3 p-3 rounded-lg max-w-xs ${
                    msg.sender === username
                      ? "ml-auto bg-blue-500 text-white"
                      : "mr-auto bg-gray-300 text-gray-800"
                  }`}
                >
                  {msg.text}
                </div>
              ))}

            <div ref={messagesEndRef} />
          </div>

          {/* Input box */}
          <form onSubmit={handleSendMessage}
            className="flex p-4 bg-gray-100 border-t">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type here..."
              className="flex-1 p-3 border rounded-l bg-white text-gray-800"
              disabled={!recipient}
            />
            <button
              type="submit"
              className="px-6 bg-blue-600 text-white rounded-r hover:bg-blue-700"
              disabled={!recipient}
            >
              Send
            </button>
          </form>

        </div>
      </div>
    </div>
  );
}
