
# Pic2Data — Turn Images Into Structured Data

Pic2Data is a web application that turns images into structured JSON data using AI.

Instead of manually looking at an image and writing down its details, you can simply upload it to Pic2Data and let AI analyze the content. It extracts relevant information and organizes it into a clean JSON format that you can use in your own projects or workflows.

The goal is simple: make image-to-data conversion faster and easier.

## What Can It Do?

- **Upload Images:** Upload an image directly from your device.
- **AI-Powered Analysis:** Analyze image content using a vision-capable AI model.
- **Multiple Analysis Modes:** Choose the type of analysis you need.
- **Structured JSON Output:** Convert visual information into organized JSON.
- **Easy Workflow:** Upload, analyze, review, and use the generated result.

## Analysis Modes

Pic2Data currently supports four analysis modes:

| Mode | Purpose |
|---|---|
| General Image | Extract information from general images |
| Document | Analyze document-related content |
| Product | Extract product-related information |
| Plant | Analyze plant-related visual information |

## Tech Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Python
- FastAPI
- Groq API
- AI Vision Model

## How It Works

1. Upload an image through the web interface.
2. Select an analysis mode.
3. Pic2Data sends the image to its backend API.
4. The backend processes the image using an AI vision model.
5. The generated structured JSON is returned to the frontend.

## Getting Started

If you want to run Pic2Data locally, follow these steps.

### Prerequisites

- Python 3.10 or newer
- Node.js and npm
- A Groq API key

### 1. Clone the Repository

```bash
git clone https://github.com/samifahim07/Pic2Data.git
cd Pic2Data
```

### 2. Set Up the Backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the `backend` directory:

```env
GROQ_API_KEY=your_groq_api_key
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
uvicorn main:app --reload
```

The backend will run at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 3. Set Up the Frontend

Open another terminal:

```bash
cd pic2data
npm install
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

## API Endpoint

The main image-generation endpoint is:

```http
POST /api/generate
```

It accepts multipart form data:

- `file` — The image to analyze.
- `mode` — The selected analysis mode.

Health check:

```http
GET /health
```

## Project Structure

```text
Pic2Data/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env
│
├── pic2data/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

## Environment Variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | API key used for AI image analysis |
| `FRONTEND_URL` | Frontend origin allowed to access the backend |

Keep your API keys private. Never commit your `.env` file or expose secret credentials in the repository.

## Current Status

Pic2Data is an ongoing project. The local application and backend API have been tested, and the project is being developed further to improve its production deployment and overall reliability.

## Why I Built This

I wanted to build something practical that connects AI with everyday tasks.

Images contain a lot of useful information, but extracting that information manually can take time. Pic2Data explores how AI can make that process simpler by turning visual content into structured, reusable data.

It's a project I'm building to learn, experiment, and create something genuinely useful..

## Author

**Fahim Abrar Chowdhury**

GitHub: [@samifahim07](https://github.com/samifahim07)

--------

*Built with curiosity, code, and a little help from AI.*






