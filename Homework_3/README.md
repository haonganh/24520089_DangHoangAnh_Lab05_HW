# Homework 3: Multi-Room Real-Time Chat & Production Deploy

Capstone project for **UIT S3T Lab 5** featuring dual real-time rooms, scoped MongoDB Change Streams, leak-free Pusher WebSocket subscriptions, modular Firebase v10+ Google OAuth, an Express 5 Bearer token guard, browser-native WebMCP tool registration with human-in-the-loop consent, and a **WCAG 2.2 Level AA** responsive CSS `@container` query layout.

## Deliverables

- **Deployed URL**: _(Add live production URL after deployment)_
- **GitHub Repository**: `https://github.com/haonganh/24520089_DangHoangAnh_Lab05_HW`
- **Code Contract Reference**: Part 2, Slide 32 (`middleware/verifyFirebaseToken.js`, `src/styles/ChatWorkspace.css`), Slide 26 (`src/hooks/useRealtimeRoom.js`, `lib/firebase.js`), Slide 27 (`server.js`, `src/hooks/useWebMcpChatTools.js`)

## Rooms

1. **Community Appeal Hub** (`community-appeal-hub`) — `#JusticeForHimassTanVuu` evidence verification
2. **Hen Ho Nhung Khong Yeu** (`hen-ho-nhung-khong-yeu`) — Khiem & Huong Giang tactical debate

## Local Setup

1. Install dependencies:
   ```bash
   cd Homework_3
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your Firebase, MongoDB Atlas, and Pusher credentials. Never commit `.env`.
3. Start the Express 5 API + Change Stream server:
   ```bash
   npm run server
   ```
4. Start the Vite frontend dev server:
   ```bash
   npm run dev
   ```
5. Run automated tests and production build:
   ```bash
   npm test
   npm run build
   ```
