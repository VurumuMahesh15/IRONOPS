# IRONOPS – Incident Management System

IRONOPS is a full-stack incident management application designed to track, acknowledge, investigate, and resolve service incidents.

It provides a centralized dashboard for monitoring incidents, filtering by severity and status, and managing the incident lifecycle.

## Features

- **Incident Dashboard:** View all incidents and summary statistics.
- **Create Incidents:** Report service disruptions with a title, description, severity, and affected service.
- **Severity Classification:** SEV1, SEV2, SEV3, and SEV4.
- **Incident Lifecycle:** Manage incidents through OPEN, ACKNOWLEDGED, and RESOLVED states.
- **Acknowledgement:** Record who acknowledged an incident.
- **Investigation Notes:** Add notes during incident investigation.
- **Resolution Tracking:** Record a resolution summary and timestamp.
- **Filtering:** Filter incidents by status and severity.
- **Conflict Handling:** Prevent duplicate acknowledgements and invalid state transitions.
- **Validation and Error Handling:** Validate requests and return structured API errors.
- **Responsive UI:** Dashboard, incident creation, and detail pages support mobile layouts.

## Technology Stack

### Frontend
- React 19
- Vite
- React Router
- Axios
- CSS

### Backend
- Node.js
- Express 5
- MongoDB
- Mongoose
- Zod

### Testing and Quality
- Jest
- Supertest
- MongoDB Memory Server
- ESLint

## Project Structure

```text
IRONOPS/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── app.js
│   ├── tests/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js (version 20 or later)
- npm
- MongoDB running locally or an accessible MongoDB instance
- Git

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/VurumuMahesh15/IRONOPS.git
cd IRONOPS
```

### 2. Configure and run the backend

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/incident_management
PORT=5001
```

Make sure MongoDB is running.

Start the backend:

```bash
npm start
```

The backend runs at:

`http://localhost:5001`

API base URL:

`http://localhost:5001/api`

### 3. Configure and run the frontend

Open another terminal from the project root:

```bash
cd frontend
npm install
cp .env.example .env
```

Configure `frontend/.env`:

```env
VITE_API_URL=http://localhost:5001/api
```

Start the frontend:

```bash
npm run dev
```

Open the Vite URL displayed in the terminal, usually:

`http://localhost:5173`

## API Documentation

Base URL:

`http://localhost:5001/api`

Successful API responses use the following structure:

```json
{
  "success": true,
  "data": {}
}
```

### 1. Create an Incident

**POST** `/incidents`

Request body:

```json
{
  "title": "Payment API returning errors",
  "description": "Payment requests are failing.",
  "severity": "SEV2",
  "affectedService": "payment-api"
}
```

Response status: `201 Created`

### 2. Get All Incidents

**GET** `/incidents`

Optional query parameters:

- `status`: OPEN, ACKNOWLEDGED, RESOLVED
- `severity`: SEV1, SEV2, SEV3, SEV4

Examples:

```http
GET /incidents
GET /incidents?status=OPEN
GET /incidents?severity=SEV1
GET /incidents?status=OPEN&severity=SEV1
```

### 3. Get an Incident by ID

**GET** `/incidents/:id`

Returns incident details, investigation notes, and lifecycle information.

### 4. Acknowledge an Incident

**PATCH** `/incidents/:id/acknowledge`

Request body:

```json
{
  "acknowledgedBy": "Mahesh"
}
```

The `acknowledgedBy` field is optional.

Response status: `200 OK`

Only OPEN incidents can be acknowledged. Duplicate acknowledgements return `409 Conflict`.

### 5. Add an Investigation Note

**POST** `/incidents/:id/notes`

Request body:

```json
{
  "body": "Identified increased database connection failures."
}
```

Response status: `201 Created`

### 6. Resolve an Incident

**PATCH** `/incidents/:id/resolve`

Request body:

```json
{
  "resolutionSummary": "Database connection pool configuration was corrected."
}
```

Response status: `200 OK`

Only ACKNOWLEDGED incidents can be resolved.

## Incident Lifecycle

```text
       OPEN
         |
         | Acknowledge
         v
   ACKNOWLEDGED
         |
         | Resolve
         v
      RESOLVED
```

The backend enforces valid state transitions using conditional database updates to prevent duplicate concurrent state transitions.

## Data Model

Each incident contains:

| Field | Description |
|---|---|
| title | Incident title |
| description | Incident description |
| severity | SEV1–SEV4 |
| affectedService | Impacted service |
| status | Current lifecycle state |
| acknowledgedBy | Person acknowledging the incident |
| acknowledgedAt | Acknowledgement timestamp |
| notes | Investigation notes |
| resolutionSummary | Resolution details |
| resolvedAt | Resolution timestamp |
| createdAt | Creation timestamp |
| updatedAt | Last update timestamp |

## Testing

The backend uses Jest, Supertest, and MongoDB Memory Server.

Run backend tests:

```bash
cd backend
npm test -- --runInBand
```

**Latest verified result: 107 tests passed.**

Run frontend lint:

```bash
cd frontend
npm run lint
```

Create a production frontend build:

```bash
cd frontend
npm run build
```

## Error Handling

The API provides structured error responses.

Example validation error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": []
}
```

Common HTTP status codes:

| Status | Meaning |
|---|---|
| 200 | Successful operation |
| 201 | Resource created |
| 400 | Invalid request or validation error |
| 404 | Resource not found |
| 409 | Conflict or invalid state transition |
| 500 | Internal server error |

## Environment Variables

Backend (`backend/.env`):

- `MONGO_URI` – MongoDB connection string.
- `PORT` – Backend server port.

Frontend (`frontend/.env`):

- `VITE_API_URL` – Backend API base URL.

Do not commit `.env` files or database credentials to version control.

## Screenshots

### Incident Dashboard
![Incident Dashboard](screenshots/Incident%20Dashboard.png)

### Incident Dashboard – Payment API
![Payment API Incident](screenshots/Incident%20Dashboard%20-%20Payment%20API.png)

### Incident Creation
![Incident Creation](screenshots/Incident%20Creation%20Screen.png)

### Acknowledged Incident
![Acknowledged Incident](screenshots/Acknowleged.png)

### Resolved Incident
![Resolved Incident](screenshots/Resolved.png)

## AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of IRONOPS.

### Development Activities

1. **Project Review:** Used Code0 to review the application structure and identify potential improvements. Independently reviewed the suggestions against the existing implementation.

2. **Backend Testing:** Used Code0 to generate additional edge-case tests for incident API endpoints. Reviewed the generated tests and corrected expectations that did not match actual API behavior.

3. **Validation and Error Handling:** Used Code0 to examine request validation, malformed inputs, and error-handling scenarios. Verified the behavior using Jest and Supertest.

4. **Debugging:** Used Code0 assistance to investigate failing test cases. Checked the route middleware, validation schemas, and service logic before making corrections.

5. **Test Verification:** Ran the complete backend test suite after corrections and verified that all 107 tests passed.

### Outcome

Code0 helped accelerate test development and review. All generated tests and suggested changes were independently examined and validated against the application.

---

**IRONOPS – Incident Management System**

Built with React, Node.js, Express, and MongoDB.