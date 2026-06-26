const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] }
});

// In-memory store: { roomId: { code, language, users: {socketId: {name, color, cursor}} } }
const rooms = {};

const COLORS = [
  "#6c63ff", "#f59e0b", "#22c55e", "#ef4444",
  "#06b6d4", "#ec4899", "#8b5cf6", "#f97316"
];

function getRoom(roomId) {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      code: "// Start coding here...\n",
      language: "javascript",
      users: {},
      history: []
    };
  }
  return rooms[roomId];
}

function getRoomUsers(roomId) {
  const room = rooms[roomId];
  if (!room) return [];
  return Object.entries(room.users).map(([id, user]) => ({
    id, ...user
  }));
}

// REST: create room
app.post("/room", (req, res) => {
  const roomId = uuidv4().slice(0, 8).toUpperCase();
  getRoom(roomId);
  res.json({ roomId });
});

// REST: check room exists
app.get("/room/:roomId", (req, res) => {
  const { roomId } = req.params;
  if (rooms[roomId]) {
    res.json({ exists: true, users: getRoomUsers(roomId).length });
  } else {
    res.json({ exists: false });
  }
});

// WebSocket
io.on("connection", (socket) => {
  let currentRoom = null;
  let currentUser = null;

  // Join room
  socket.on("join-room", ({ roomId, username }) => {
    currentRoom = roomId;
    const room = getRoom(roomId);

    // Assign color
    const usedColors = Object.values(room.users).map(u => u.color);
    const color = COLORS.find(c => !usedColors.includes(c)) || COLORS[0];

    currentUser = { name: username, color, cursor: null };
    room.users[socket.id] = currentUser;

    socket.join(roomId);

    // Send current state to new user
    socket.emit("room-state", {
      code: room.code,
      language: room.language,
      users: getRoomUsers(roomId)
    });

    // Notify others
    socket.to(roomId).emit("user-joined", {
      id: socket.id,
      ...currentUser
    });

    // Broadcast updated user list
    io.to(roomId).emit("users-update", getRoomUsers(roomId));
  });

  // Code change (full document sync)
  socket.on("code-change", ({ roomId, code, delta }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.code = code;

    // Broadcast to everyone else
    socket.to(roomId).emit("code-update", { code, delta, authorId: socket.id });
  });

  // Language change
  socket.on("language-change", ({ roomId, language }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.language = language;
    socket.to(roomId).emit("language-update", { language });
  });

  // Cursor position
  socket.on("cursor-move", ({ roomId, cursor }) => {
    const room = rooms[roomId];
    if (!room || !room.users[socket.id]) return;
    room.users[socket.id].cursor = cursor;
    socket.to(roomId).emit("cursor-update", {
      id: socket.id,
      cursor,
      color: room.users[socket.id].color,
      name: room.users[socket.id].name
    });
  });

  // Chat message
  socket.on("chat-message", ({ roomId, message }) => {
    const room = rooms[roomId];
    if (!room || !room.users[socket.id]) return;
    const user = room.users[socket.id];
    io.to(roomId).emit("chat-message", {
      id: Date.now(),
      author: user.name,
      color: user.color,
      message,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    });
  });

  // Disconnect
  socket.on("disconnect", () => {
    if (!currentRoom || !rooms[currentRoom]) return;
    delete rooms[currentRoom].users[socket.id];
    io.to(currentRoom).emit("user-left", { id: socket.id });
    io.to(currentRoom).emit("users-update", getRoomUsers(currentRoom));

    // Clean up empty rooms after 30 min
    if (Object.keys(rooms[currentRoom].users).length === 0) {
      setTimeout(() => {
        if (rooms[currentRoom] && Object.keys(rooms[currentRoom].users).length === 0) {
          delete rooms[currentRoom];
        }
      }, 30 * 60 * 1000);
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`✅ Collab Editor server running on http://localhost:${PORT}`);
});
