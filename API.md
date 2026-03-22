# iChat Backend API Documentation

**Base URL:** `http://localhost:3000`

All authenticated endpoints require:
```
Authorization: Bearer <accessToken>
```

---

## Health

### `GET /health`

Check if the server is running.

**Response** `200`
```json
{ "status": "ok" }
```

---

## Auth

### `POST /auth/apple`

Exchange an Apple Sign-In identity token for JWT tokens.

**Body**
```json
{
  "identityToken": "eyJraWQiOi...",
  "displayName": "John Doe"        // optional, used on first sign-in
}
```

**Response** `200`
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "John Doe",
    "email": "john@icloud.com",
    "avatarUrl": null
  }
}
```

**Notes:**
- On first call, creates the user. On subsequent calls, returns the existing user.
- Access token expires in **15 minutes**.
- Refresh token expires in **30 days**.

---

### `POST /auth/signup`

Create a new account with email and password.

**Body**
```json
{
  "email": "john@example.com",
  "password": "MyP@ssw0rd",
  "displayName": "John Doe"
}
```

**Validation:**
- `email` — valid email format, must not already be in use
- `password` — minimum 8 characters
- `displayName` — minimum 1 character

**Response** `201`
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "John Doe",
    "email": "john@example.com",
    "avatarUrl": null
  }
}
```

**Errors:**
- `400` — Email already in use, or validation error

---

### `POST /auth/login`

Sign in with email and password.

**Body**
```json
{
  "email": "john@example.com",
  "password": "MyP@ssw0rd"
}
```

**Response** `200`
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "John Doe",
    "email": "john@example.com",
    "avatarUrl": null
  }
}
```

**Errors:**
- `401` — Invalid email or password

---

### `POST /auth/refresh`

Get a new token pair using a refresh token.

**Body**
```json
{
  "refreshToken": "eyJhbGciOi..."
}
```

**Response** `200`
```json
{
  "accessToken": "eyJhbGciOi...",
  "refreshToken": "eyJhbGciOi..."
}
```

---

## Users

All endpoints require authentication.

### `GET /users/me`

Get the current user's profile.

**Response** `200`
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "displayName": "John Doe",
  "email": "john@icloud.com",
  "avatarUrl": null,
  "createdAt": "2026-03-18T12:00:00.000Z"
}
```

---

### `PATCH /users/me`

Update the current user's profile. All fields are optional — only include what you want to change.

**Body**
```json
{
  "displayName": "Johnny",
  "avatarUrl": "https://example.com/avatar.jpg",
  "pushToken": "abc123..."
}
```

**Response** `200` — same shape as `GET /users/me`

---

### `GET /users/search?q=john`

Search users by display name or email. Returns up to 20 results.

| Param | Type   | Required | Description          |
|-------|--------|----------|----------------------|
| `q`   | string | yes      | Search term (min 1 char) |

**Response** `200`
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "John Doe",
    "email": "john@icloud.com",
    "avatarUrl": null,
    "createdAt": "2026-03-18T12:00:00.000Z"
  }
]
```

---

## Conversations

All endpoints require authentication.

### `GET /conversations`

List all conversations the current user is a member of, including the last message and unread count.

**Response** `200`
```json
[
  {
    "id": "abc123def456",
    "type": "direct",
    "name": null,
    "createdBy": "550e8400-...",
    "createdAt": "2026-03-18T12:00:00.000Z",
    "updatedAt": "2026-03-18T12:00:00.000Z",
    "participants": [
      { "userId": "550e8400-...", "displayName": "John Doe", "role": "admin" },
      { "userId": "660f9500-...", "displayName": "Jane Smith", "role": "member" }
    ],
    "lastMessage": {
      "content": "Hey, how are you?",
      "senderId": "550e8400-...",
      "createdAt": "2026-03-18T13:00:00.000Z"
    },
    "unreadCount": 3
  }
]
```

---

### `POST /conversations`

Create a new conversation.

**Body**
```json
{
  "type": "direct",
  "participantIds": ["660f9500-..."]
}
```

For group conversations:
```json
{
  "type": "group",
  "name": "Weekend Plans",
  "participantIds": ["660f9500-...", "770a0600-..."]
}
```

**Rules:**
- `direct` must have exactly **1** participant ID (the other person). You are added automatically.
- `group` can have 1+ participant IDs. A `name` is optional but recommended.

**Response** `201` — same shape as a single item from `GET /conversations`

---

### `GET /conversations/:id`

Get conversation details and participants.

**Response** `200`
```json
{
  "id": "abc123def456",
  "type": "group",
  "name": "Weekend Plans",
  "createdBy": "550e8400-...",
  "createdAt": "2026-03-18T12:00:00.000Z",
  "updatedAt": "2026-03-18T12:00:00.000Z",
  "participants": [
    { "userId": "550e8400-...", "displayName": "John Doe", "role": "admin" },
    { "userId": "660f9500-...", "displayName": "Jane Smith", "role": "member" }
  ]
}
```

**Errors:**
- `403` — you are not a participant

---

### `PATCH /conversations/:id`

Update a conversation's name (group chats).

**Body**
```json
{
  "name": "New Group Name"
}
```

**Response** `200`
```json
{
  "id": "abc123def456",
  "name": "New Group Name"
}
```

---

### `POST /conversations/:id/participants`

Add a user to a conversation. You must be a participant yourself.

**Body**
```json
{
  "userId": "770a0600-..."
}
```

**Response** `201`
```json
{ "ok": true }
```

---

### `DELETE /conversations/:id/participants/:userId`

Remove a user from a conversation, or leave it yourself.

- Any participant can remove **themselves** (leave).
- Only **admins** can remove other participants.

**Response** `204` — no body

---

## Messages

All endpoints require authentication.

### `GET /conversations/:id/messages`

Load message history with cursor-based pagination. Messages are returned newest-first.

| Param    | Type   | Required | Default | Description                              |
|----------|--------|----------|---------|------------------------------------------|
| `cursor` | string | no       | —       | ISO timestamp from previous `nextCursor` |
| `limit`  | number | no       | 20      | 1–100                                    |

**Response** `200`
```json
{
  "data": [
    {
      "id": "880b1700-...",
      "conversationId": "abc123def456",
      "senderId": "550e8400-...",
      "senderName": "John Doe",
      "content": "Hey!",
      "type": "text",
      "replyToId": null,
      "createdAt": "2026-03-18T13:05:00.000Z",
      "editedAt": null
    }
  ],
  "nextCursor": "2026-03-18T13:00:00.000Z",
  "hasMore": true
}
```

**Pagination flow:**
1. First call: `GET /conversations/:id/messages`
2. Next page: `GET /conversations/:id/messages?cursor=2026-03-18T13:00:00.000Z`
3. Repeat until `hasMore` is `false`

**Note:** Messages are **sent** via WebSocket (see below), not REST. This endpoint is only for loading history.

---

## WebSocket

### Connect

```
ws://localhost:3000/ws?token=<accessToken>
```

The JWT access token is passed as a query parameter. The connection is rejected with close code `4001` if the token is missing or invalid.

On connect, the server automatically joins you to all your conversation rooms and broadcasts your online status.

---

### Client → Server Events

Send JSON messages over the WebSocket:

#### `send_message`

```json
{
  "type": "send_message",
  "conversationId": "abc123def456",
  "content": "Hello!",
  "replyToId": "880b1700-..."
}
```
- `replyToId` is optional (for reply threads).
- The message is persisted to the database and broadcast to all participants.

#### `typing_start`

```json
{
  "type": "typing_start",
  "conversationId": "abc123def456"
}
```

#### `mark_read`

```json
{
  "type": "mark_read",
  "conversationId": "abc123def456",
  "timestamp": "2026-03-18T13:05:00.000Z"
}
```
- Updates your `last_read_at` for unread count calculation.

---

### Server → Client Events

You will receive these JSON messages:

#### `new_message`

```json
{
  "type": "new_message",
  "id": "880b1700-...",
  "conversationId": "abc123def456",
  "sender": { "id": "550e8400-...", "displayName": "John Doe" },
  "content": "Hello!",
  "createdAt": "2026-03-18T13:05:00.000Z"
}
```

#### `typing`

```json
{
  "type": "typing",
  "conversationId": "abc123def456",
  "userId": "550e8400-..."
}
```

#### `read_receipt`

```json
{
  "type": "read_receipt",
  "conversationId": "abc123def456",
  "userId": "550e8400-...",
  "timestamp": "2026-03-18T13:05:00.000Z"
}
```

#### `user_online` / `user_offline`

```json
{ "type": "user_online", "userId": "550e8400-..." }
{ "type": "user_offline", "userId": "550e8400-..." }
```

#### `error`

```json
{ "type": "error", "message": "Invalid message format" }
```

---

## Error Responses

All errors follow this shape:

```json
{ "error": "Description of what went wrong" }
```

| Status | Meaning                              |
|--------|--------------------------------------|
| 400    | Bad request / validation error       |
| 401    | Missing or invalid token             |
| 403    | Not a participant / not authorized   |
| 404    | Resource not found                   |
| 500    | Internal server error                |

---

## Typical iOS Flow

1. **Sign in:** Show Apple Sign-In → get `identityToken` → `POST /auth/apple` → store tokens in Keychain
2. **Load conversations:** `GET /conversations` → display list with last message + unread badges
3. **Open chat:** `GET /conversations/:id/messages` → load history, paginate on scroll-up
4. **Connect WebSocket:** `ws://host/ws?token=...` → receive real-time messages
5. **Send message:** Send `send_message` over WebSocket (not REST)
6. **Typing indicator:** Send `typing_start` when user begins typing
7. **Mark read:** Send `mark_read` when conversation is viewed
8. **Token refresh:** When a 401 is returned, call `POST /auth/refresh` → retry the request
