# EduPlatform Backend

Two-microservice backend for an educational platform.

## Architecture

- **Main API** (Nest.js) — REST API with JWT auth, CRUD for courses/lessons, image upload, Redis caching
- **Image Worker** (Express.js) — Kafka consumer that processes images (compress + watermark) via Sharp

## Quick Start

### 1. Start infrastructure

```bash
docker-compose up -d
```

This starts MongoDB, Redis, Kafka, and Zookeeper.

### 2. Install dependencies

```bash
cd main-api && npm install
cd ../image-worker && npm install
```

### 3. Configure environment

Both services have `.env` files with sensible defaults for local development:

| Variable | Default | Description |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/eduplatform` | MongoDB connection |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `KAFKA_BROKER` | `localhost:9092` | Kafka broker |
| `JWT_SECRET` | `super-secret-jwt-key-change-in-production` | JWT signing secret |
| `PORT` | `3000` / `3001` | Service port |

### 4. Start services

```bash
# Terminal 1 — Main API
cd main-api && npm run start:dev

# Terminal 2 — Image Worker
cd image-worker && npm start
```

## Testing the flow

### Register a teacher

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Teacher","email":"teacher@test.com","password":"123456","role":"teacher"}'
```

### Register a student

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Student","email":"student@test.com","password":"123456","role":"student"}'
```

### Login (get JWT)

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@test.com","password":"123456"}'
```

Save the `access_token` from the response.

### Create a course (teacher only)

```bash
curl -X POST http://localhost:3000/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YTExNWU1OTM4M2QzOTIwNjA5MTViNWUiLCJlbWFpbCI6InRlYWNoZXJAdGVzdC5jb20iLCJyb2xlIjoidGVhY2hlciIsImlhdCI6MTc3OTUyNDUzOSwiZXhwIjoxNzgwMTI5MzM5fQ.FdsmXIMC7V1Ot628LKqXItTJd24qJsgVDM7bHB1yot0" \
  -d '{"title":"Node.js Basics","description":"Learn Node.js from scratch"}'
```

### Enroll in a course (student only)

```bash
curl -X POST http://localhost:3000/courses/6a11640e383d392060915b66/enroll \
  -H "Authorization: Bearer <STUDENT_TOKEN>"
```

### Upload a course cover image

```bash
curl -X POST http://localhost:3000/upload/course-cover \
  -H "Authorization: Bearer <TOKEN>" \
  -F "file=@/path/to/image.jpg"
```

The API saves the original and sends a Kafka event. The Image Worker picks it up, compresses it, adds a watermark, and updates the status to `ready`.

### View processed image

```bash
curl http://localhost:3000/uploads/<FILENAME>
```

## API Endpoints

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Register (body: name, email, password, role) |
| POST | `/auth/login` | Login, returns JWT |

### Courses
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/courses` | — | List all courses (cached) |
| GET | `/courses/:id` | — | Course details (cached) |
| POST | `/courses` | teacher | Create course |
| PUT | `/courses/:id` | teacher owner | Update course |
| DELETE | `/courses/:id` | teacher owner | Delete course |
| POST | `/courses/:id/enroll` | student | Enroll in course |

### Lessons
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/courses/:courseId/lessons` | — | List lessons |
| POST | `/courses/:courseId/lessons` | teacher owner | Add lesson |
| PUT | `/lessons/:id` | JWT | Update lesson |
| DELETE | `/lessons/:id` | JWT | Delete lesson |

### Uploads
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/upload/course-cover` | JWT | Upload course cover |
| POST | `/upload/lesson-image` | JWT | Upload lesson image |
| GET | `/uploads/:filename` | — | Get processed image |

## Caching

- `GET /courses` and `GET /courses/:id` are cached in Redis (5 min TTL)
- Cache is invalidated on course create, update, or delete

## Image Processing Flow

1. Main API saves original → sets status `processing`
2. Main API sends Kafka event → topic `image.uploaded`
3. Image Worker consumes event → compresses + watermarks via Sharp
4. Image Worker saves processed file → updates status to `ready`
5. Image Worker sends confirmation → topic `image.processed`

## Tech Stack

| Technology | Role |
|---|---|
| Nest.js | Main API |
| Express.js | Image Worker |
| MongoDB | Database |
| Mongoose | ODM |
| Redis | Caching |
| Kafka | Async messaging (2 topics) |
| Sharp | Image processing |
