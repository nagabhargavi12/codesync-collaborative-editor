# CodeSync — Real-time Collaborative Code Editor

A full-stack real-time collaborative code editor where multiple developers can write, edit, and execute code simultaneously in the same room — similar to Google Docs but for code.

Built with Node.js, Socket.io, and CodeMirror as a placement preparation project demonstrating real-time systems, WebSocket architecture, and full-stack development.

---

## Live Features

- Real-time code synchronization across all connected users
- Live cursor tracking with colored indicators per user
- Multi-language code execution — JavaScript, Python, C, C++, Java
- Room-based sessions — create a room and share the ID to collaborate
- Built-in team chat without leaving the editor
- User presence panel showing who is currently in the room
- Syntax highlighting with the Dracula theme via CodeMirror
- Language-specific starter code on language switch

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML, CSS, JavaScript | UI and editor |
| Editor | CodeMirror 5 | Syntax highlighting and editing |
| Backend | Node.js + Express | REST API and server |
| Real-time | Socket.io | WebSocket communication |
| Code Execution | Judge0 CE Public API | Run Python, C, C++, Java |
| Package Manager | npm | Dependency management |

---

## Architecture

```
Browser (User A)                    Browser (User B)
      |                                     |
      |         WebSocket (Socket.io)       |
      |                                     |
      └──────────► Node.js Server ◄─────────┘
                   Express + Socket.io
                          |
                   In-memory Rooms
                   {
                     roomId: {
                       code: string,
                       language: string,
                       users: { socketId: { name, color, cursor } }
                     }
                   }
                          |
                   Broadcasts changes
                   to all users in room


Code Execution Flow:
User clicks Run
      |
      ├── JavaScript → Executes in browser via Function constructor
      |
      └── Python / C / C++ / Java
                |
                ▼
          Judge0 CE Public API (ce.judge0.com)
                |
          Sandboxed execution
                |
          Output returned to browser
```

---

## Project Structure

```
codesync-collaborative-editor/
├── backend/
│   ├── server.js          # Express + Socket.io server, room management
│   └── package.json       # Node.js dependencies
├── frontend/
│   └── index.html         # Complete UI — editor, chat, output panel
└── README.md
```

---

## WebSocket Events

| Event | Direction | Description |
|---|---|---|
| `join-room` | Client → Server | User joins a room with name |
| `room-state` | Server → Client | Sends current code, language, users to new joiner |
| `code-change` | Client → Server | Emitted on every keystroke |
| `code-update` | Server → Client | Broadcasts code to all other users in room |
| `cursor-move` | Client → Server | Sends cursor position |
| `cursor-update` | Server → Client | Shows remote user cursor in editor |
| `language-change` | Client → Server | User switches language |
| `language-update` | Server → Client | Syncs language change to all users |
| `chat-message` | Both | Chat messages within a room |
| `users-update` | Server → Client | Updated user list on join or leave |

---

## Getting Started

### Prerequisites

- Node.js v18 or above — nodejs.org
- Python 3 (for serving frontend locally)

### Installation

```bash
# Clone the repository
git clone https://github.com/nagabhargavi12/codesync-collaborative-editor.git
cd codesync-collaborative-editor

# Install backend dependencies
cd backend
npm install
```

### Running the Application

```bash
# Terminal 1 — Start backend server
cd backend
node server.js
# Server runs on http://localhost:3001

# Terminal 2 — Serve frontend
cd frontend
python -m http.server 3000
# Open http://localhost:3000 in browser
```

### Testing Collaboration

1. Open `http://localhost:3000` in two browser tabs
2. In Tab 1 — enter your name and click **Create new room**
3. Copy the Room ID shown in the top bar
4. In Tab 2 — enter a different name, click **Join Room**, paste the Room ID
5. Start typing in either tab and see changes sync live

---

## Key Design Decisions

**Why WebSockets over HTTP polling?**
WebSockets maintain a persistent bidirectional connection between client and server. HTTP polling would require clients to repeatedly request updates, introducing latency and wasting bandwidth. For real-time collaboration, WebSockets are the correct architectural choice.

**Why last-write-wins sync instead of OT/CRDT?**
For the scope of this project, last-write-wins full document sync is simple, predictable, and sufficient for small teams. In production systems like Google Docs, Operational Transformation or CRDTs handle conflict-free concurrent edits. This is a clear and conscious trade-off.

**Why Judge0 CE for code execution?**
Judge0 CE is an open-source sandboxed code execution system that supports 60+ languages. The public instance at ce.judge0.com allows code execution without requiring users to set up a backend compiler environment. JavaScript is executed locally in the browser using the Function constructor for instant output.

**Why in-memory room storage?**
For this use case, in-memory storage is fast and requires no database setup. The trade-off is that rooms are lost on server restart. In a production system, rooms and code history would be persisted in PostgreSQL or Redis.

---

## Potential Improvements

- Implement Operational Transformation or CRDTs for true conflict-free collaborative editing
- Add Redis Pub/Sub as a message broker to scale across multiple server instances
- Add PostgreSQL for room and code history persistence
- Integrate GitHub OAuth for user authentication
- Add version history — save and restore code snapshots
- Support custom stdin input for code execution
- Add video/audio calling within rooms

---

## Concepts Demonstrated

- WebSocket-based real-time bidirectional communication
- Room-based event broadcasting with Socket.io
- Client-side code execution using the browser's JavaScript engine
- Third-party API integration for sandboxed code execution
- Remote cursor synchronization across clients
- Full-stack JavaScript development with Node.js

---

## Author

Naga Bhargavi
B.E. Computer Science and Engineering
Vasavi College of Engineering, Hyderabad

GitHub: github.com/nagabhargavi12
