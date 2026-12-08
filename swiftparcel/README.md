# SwiftParcel Courier Booking & Tracking System

Full-stack MERN (MongoDB, Express, React with Vite, Node.js) application for booking and tracking regional courier parcels, managing operational hubs with caching, and dispatching asynchronous booking notifications.

---

## 1. Setup & Run Instructions

### Prerequisites
- Node.js (v18+ recommended; verified on v24.13.0)
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or provide a MongoDB Atlas URI in `backend/.env`)

### Environment Variables

**`backend/.env`** (see `backend/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
JWT_SECRET=swiftparcel_super_secret_jwt_key_2026
CORS_ORIGIN=http://localhost:5173
```

**`frontend/.env`** (see `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000
```

### Install Dependencies & Seed Database
```powershell
# 1. Backend setup & seed
cd swiftparcel/backend
npm install
npm run seed
npm start

# 2. Frontend setup (in a separate terminal)
cd swiftparcel/frontend
npm install
npm run dev
```

### Seeded Test Credentials
| Role | Email | Password |
| :--- | :--- | :--- |
| Agent | `agent@swiftparcel.com` | `Agent@123` |
| Admin | `admin@swiftparcel.com` | `Admin@123` |
| Customer | `customer@swiftparcel.com` | `Customer@123` |

Seeded hubs include 3 operational hubs (`Mumbai Central Hub`, `Delhi North Hub`, `Bengaluru Tech Hub`) and 1 non-operational hub (`Pune Maintenance Hub`).

---

## 2. API Endpoint Table

All endpoints are mounted under `/api/v1/`.

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (bcrypt hash, role always forced to `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue 1-hour JWT containing `id` and `role` |
| `GET` | `/api/v1/hubs` | Public | List all hubs (cached 60s under `hubs:all` with `X-Cache: HIT/MISS`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle hub `isOperational` flag and invalidate `hubs:all` cache |
| `POST` | `/api/v1/parcels` | Customer | Book a parcel (validates body pre-DB, computes charge server-side, emits `parcel-booked`) |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer's parcels newest first with populated hub info |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel own parcel when status is `booked` (`403` if non-owner, `400` otherwise) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel forward one step (`booked → in-transit → out-for-delivery → delivered`) |

---

## 3. Task 1 / Task 2: Bundle Size & Lazy Loading Evidence

`AgentPanel` is loaded via `React.lazy(() => import('./pages/AgentPanel'))` wrapped in `<Suspense fallback={<div>Loading agent tools...</div>}>` so customer sessions never download agent-only code.

| Build Stage | Main JS Bundle | Gzip Size | Separate `AgentPanel` Chunk | Evidence File |
| :--- | :--- | :--- | :--- | :--- |
| Before `React.lazy` | `dist/assets/index-DUdMRr7b.js` — **179.67 kB** | 58.02 kB | None (bundled into main) | `evidence/build-before.txt` |
| After `React.lazy` | `dist/assets/index-aPS92qIf.js` — **178.04 kB** | 57.93 kB | `dist/assets/AgentPanel-Bu92Mgig.js` (**3.05 kB**, gzip 1.41 kB) | `evidence/build-after.txt` |

Automated headless Chrome verification (`evidence/frontend-e2e.txt`) confirmed that `AgentPanel-Bu92Mgig.js` is **not** requested when logging in as a customer or visiting `/book` and `/my-parcels`, and is dynamically fetched only when `/agent` is opened.

### Manual Steps to Capture DevTools Network Screenshot (Slow 3G)
1. Build and preview the production bundle: `cd swiftparcel/frontend && npm run build && npx vite preview --port 5173`.
2. Open `http://localhost:5173` in Chrome/Edge, press `F12` → **Network** tab, check **Disable cache**, and set throttling to **Slow 3G**.
3. Log in as `agent@swiftparcel.com` / `Agent@123` (or open `/book` first, clear Network log, then click **Agent Panel** in the navbar).
4. Observe `"Loading agent tools..."` briefly while `AgentPanel-*.js` downloads on demand, and save the DevTools Network screenshot to `evidence/`.

---

## 4. Task 3: Richardson Maturity Model Level

The SwiftParcel REST API reaches **Level 2** of the Richardson Maturity Model.
It exposes distinct resource-oriented URIs (`/api/v1/hubs`, `/api/v1/parcels`, `/api/v1/parcels/:id/cancel`) paired with proper HTTP verbs (`GET`, `POST`, `PATCH`) and semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links in response payloads.

---

## 5. Task 4: Mapped Database Error Responses

Captured JSON responses from `evidence/api-tests.txt`:

**1. Mongoose `ValidationError` → `400` (with list of messages)**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    "Weight cannot exceed 30 kg"
  ]
}
```

**2. Duplicate Key (`code: 11000`, duplicate email on register) → `409`**
```json
{
  "success": false,
  "message": "Duplicate value for email: already exists"
}
```

**3. Invalid ObjectId (`CastError`) → `400`**
```json
{
  "success": false,
  "message": "Invalid _id: invalid-object-id-123"
}
```

---

## 6. Task 5(b): `GET /api/v1/hubs` Cache Performance (MISS vs HIT)

Measured with `curl.exe -s -D - -o NUL -w "TIME_TOTAL=%{time_total}\n" http://127.0.0.1:5000/api/v1/hubs` (invalidating `hubs:all` via `PATCH /api/v1/hubs/:id` before each MISS; raw data in `evidence/hubs-cache-bench.txt`):

| Request # | `X-Cache: MISS` Time | `X-Cache: HIT` Time |
| :--- | :--- | :--- |
| 1 | 5.88 ms (`0.005877 s`) | 3.39 ms (`0.003385 s`) |
| 2 | 9.70 ms (`0.009703 s`) | 4.58 ms (`0.004576 s`) |
| 3 | 7.59 ms (`0.007585 s`) | 4.64 ms (`0.004640 s`) |
| **Average** | **7.72 ms** | **4.20 ms** |

**Interpretation:** Cached `HIT` responses are nearly twice as fast end-to-end (and ~5× faster at the Express handler level, ~0.7–1.4 ms vs ~4.3–6.6 ms in `evidence/server-logs.txt`) because `node-cache` serves the hub list directly from in-process memory without a MongoDB round-trip.

*Note: You can also re-record these response times and `X-Cache` headers in Postman or Thunder Client for submission screenshots if required.*

---

## 7. Task 5(c): Non-Blocking Event Notification Evidence

Console output captured from `evidence/server-logs.txt` during `POST /api/v1/parcels`:

```text
[NOTIFY] start 2026-12-08T08:38:59.764Z | trackingId=SP17967191397559736 destination=Hyderabad email=testuser@swiftparcel.com
[POST] [/api/v1/parcels] [201] [14.53 ms]
[NOTIFY] start 2026-12-08T08:38:59.778Z | trackingId=SP17967191397734547 destination=Chennai email=testuser@swiftparcel.com
[POST] [/api/v1/parcels] [201] [11.13 ms]
[NOTIFY] done 2026-12-08T08:39:01.775Z | SMS sent for SP17967191397559736
[NOTIFY] done 2026-12-08T08:39:01.790Z | SMS sent for SP17967191397734547
```

Notice that `[POST] [/api/v1/parcels] [201]` completes in **14.53 ms** / **11.13 ms**, appearing **2 seconds before** `[NOTIFY] done` (`08:38:59.764Z` → `08:39:01.775Z`).

---

## 8. Task 5(d): Horizontal Scaling (3 Backend Instances Behind a Load Balancer)

With 3 backend instances behind a load balancer, an in-memory `node-cache` gives each instance an isolated cache, so `PATCH /hubs/:id` only invalidates `hubs:all` on the single instance that handled the request while the other two instances keep serving stale hub data until their 60s TTL expires. Likewise, Node's in-process `EventEmitter` only notifies the local instance's listener and loses pending 2-second SMS jobs if that process crashes or restarts. To keep the API stateless so any instance can serve any request identically, replace `node-cache` with a shared distributed cache such as **Redis**, and replace `EventEmitter` with a durable message broker/queue such as **RabbitMQ**, **Kafka**, or **BullMQ on Redis**.
