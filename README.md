# EduPlatform Backend

Двухмикросервисный бэкенд для образовательной платформы.

## Архитектура

- **Main API** (Nest.js) — REST API с JWT-аутентификацией, CRUD для курсов/уроков, загрузка изображений, кеширование в Redis
- **Image Worker** (Express.js) — Kafka-потребитель, обрабатывающий изображения (сжатие + водяной знак) через Sharp

## Быстрый старт

### 1. Запуск инфраструктуры

```bash
docker-compose up -d
```

Это запускает MongoDB, Redis, Kafka и Zookeeper.

### 2. Установка зависимостей

```bash
cd main-api && npm install
cd ../image-worker && npm install
```

### 3. Настройка окружения

Оба сервиса содержат файлы `.env` с подходящими значениями по умолчанию для локальной разработки:

| Переменная | Значение по умолчанию | Описание |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/eduplatform` | Подключение к MongoDB |
| `REDIS_HOST` | `localhost` | Хост Redis |
| `REDIS_PORT` | `6379` | Порт Redis |
| `KAFKA_BROKER` | `localhost:9092` | Брокер Kafka |
| `JWT_SECRET` | `super-secret-jwt-key-change-in-production` | Секрет для подписи JWT |
| `PORT` | `3000` / `3001` | Порт сервиса |

### 4. Запуск сервисов

```bash
# Терминал 1 — Main API
cd main-api && npm run start:dev

# Терминал 2 — Image Worker
cd image-worker && npm start
```

## Проверка работы

### Регистрация учителя

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Teacher","email":"teacher@test.com","password":"123456","role":"teacher"}'
```

### Регистрация студента

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Student","email":"student@test.com","password":"123456","role":"student"}'
```

### Вход (получение JWT)

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"teacher@test.com","password":"123456"}'
```

Сохраните `access_token` из ответа.

### Создание курса (только учитель)

```bash
curl -X POST http://localhost:3000/courses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI2YTExNWU1OTM4M2QzOTIwNjA5MTViNWUiLCJlbWFpbCI6InRlYWNoZXJAdGVzdC5jb20iLCJyb2xlIjoidGVhY2hlciIsImlhdCI6MTc3OTUyNDUzOSwiZXhwIjoxNzgwMTI5MzM5fQ.FdsmXIMC7V1Ot628LKqXItTJd24qJsgVDM7bHB1yot0" \
  -d '{"title":"Node.js Basics","description":"Learn Node.js from scratch"}'
```

### Запись на курс (только студент)

```bash
curl -X POST http://localhost:3000/courses/6a11640e383d392060915b66/enroll \
  -H "Authorization: Bearer <STUDENT_TOKEN>"
```

### Загрузка обложки курса

```bash
curl -X POST http://localhost:3000/upload/course-cover \
  -H "Authorization: Bearer <TOKEN>" \
  -F "file=@/path/to/image.jpg"
```

API сохраняет оригинал и отправляет событие в Kafka. Image Worker забирает его, сжимает, добавляет водяной знак и обновляет статус на `ready`.

### Просмотр обработанного изображения

```bash
curl http://localhost:3000/uploads/<FILENAME>
```

## API Endpoints

### Auth
| Метод | Путь | Описание |
|---|---|---|
| POST | `/auth/register` | Регистрация (body: name, email, password, role) |
| POST | `/auth/login` | Вход, возвращает JWT |

### Courses
| Метод | Путь | Auth | Описание |
|---|---|---|---|
| GET | `/courses` | — | Список всех курсов (кешируется) |
| GET | `/courses/:id` | — | Детали курса (кешируется) |
| POST | `/courses` | teacher | Создание курса |
| PUT | `/courses/:id` | teacher owner | Обновление курса |
| DELETE | `/courses/:id` | teacher owner | Удаление курса |
| POST | `/courses/:id/enroll` | student | Запись на курс |

### Lessons
| Метод | Путь | Auth | Описание |
|---|---|---|---|
| GET | `/courses/:courseId/lessons` | — | Список уроков |
| POST | `/courses/:courseId/lessons` | teacher owner | Добавление урока |
| PUT | `/lessons/:id` | JWT | Обновление урока |
| DELETE | `/lessons/:id` | JWT | Удаление урока |

### Uploads
| Метод | Путь | Auth | Описание |
|---|---|---|---|
| POST | `/upload/course-cover` | JWT | Загрузка обложки курса |
| POST | `/upload/lesson-image` | JWT | Загрузка изображения урока |
| GET | `/uploads/:filename` | — | Получение обработанного изображения |

## Кеширование

- `GET /courses` и `GET /courses/:id` кешируются в Redis (TTL 5 мин)
- Кеш сбрасывается при создании, обновлении или удалении курса

## Процесс обработки изображений

1. Main API сохраняет оригинал → устанавливает статус `processing`
2. Main API отправляет событие в Kafka → топик `image.uploaded`
3. Image Worker получает событие → сжимает + добавляет водяной знак через Sharp
4. Image Worker сохраняет обработанный файл → обновляет статус на `ready`
5. Image Worker отправляет подтверждение → топик `image.processed`

## Технологический стек

| Технология | Роль |
|---|---|
| Nest.js | Main API |
| Express.js | Image Worker |
| MongoDB | База данных |
| Mongoose | ODM |
| Redis | Кеширование |
| Kafka | Асинхронный обмен сообщениями (2 топика) |
| Sharp | Обработка изображений |
