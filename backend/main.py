
import os
import json
import base64
from io import BytesIO
from pathlib import Path
from datetime import datetime, timezone

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from groq import AsyncGroq, AuthenticationError

# --------------------------------------------------
# ENVIRONMENT
# --------------------------------------------------

BASE_DIR = Path(__file__).resolve().parent
ENV_PATH = BASE_DIR / ".env"

load_dotenv(ENV_PATH, override=True, encoding="utf-8-sig")

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_API_KEY = GROQ_API_KEY.strip('"').strip("'")

MODEL = "qwen/qwen3.8-27b"

client = AsyncGroq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# Frontend URL is configured through Render Environment Variables.
FRONTEND_URL = os.getenv("FRONTEND_URL", "").strip().rstrip("/")

print("PIC2DATA ENV FOUND:", ENV_PATH.exists())
print("GROQ KEY LOADED:", bool(GROQ_API_KEY))
print("FRONTEND URL CONFIGURED:", bool(FRONTEND_URL))

# --------------------------------------------------
# APP
# --------------------------------------------------

app = FastAPI(
    title="Pic2Data API",
    description="Turn Images Into Structured Data",
    version="1.3.0"
)

allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

if FRONTEND_URL:
    allowed_origins.append(FRONTEND_URL)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------------------------------------------------
# EXTRACTION PROMPTS
# --------------------------------------------------

PROMPTS = {
    "general": """
Analyze this image and extract meaningful visual information.

Return JSON with:
{
  "image_description": "",
  "detected_objects": [],
  "scene_analysis": {
    "environment": "",
    "colors": [],
    "composition": ""
  },
  "extracted_text": [],
  "important_details": [],
  "visual_observations": []
}

Describe only visible information. Do not invent details.
""",

    "document": """
Analyze this document or text-containing image carefully.

Return JSON with:
{
  "document_type": "",
  "document_title": "",
  "extracted_text": [],
  "sections": [],
  "tables": [],
  "key_information": [],
  "dates": [],
  "numbers_and_amounts": [],
  "document_summary": ""
}

Extract text as accurately as possible.
Preserve reading order and table structure.
Use empty arrays when information is unavailable.
Do not guess unreadable text.
""",

    "product": """
Analyze the visible product and its packaging.

Return JSON with:
{
  "product_name": "",
  "brand": "",
  "category": "",
  "visible_labels": [],
  "features": [],
  "packaging_details": [],
  "colors": [],
  "condition": "",
  "estimated_product_type": "",
  "visual_description": ""
}

Only report information visible in the image.
Do not invent price, specifications or brand details.
""",

    "plant": """
Analyze the visible plant or leaf.

Return JSON with:
{
  "plant_description": "",
  "visible_plant_parts": [],
  "leaf_observations": {
    "color": [],
    "spots_or_lesions": [],
    "yellowing": "",
    "texture": "",
    "damage_pattern": ""
  },
  "possible_symptoms": [],
  "possible_causes": [],
  "visual_severity": "",
  "recommendations": [],
  "diagnostic_limitations": ""
}

IMPORTANT:
- Describe visible symptoms, not confirmed disease.
- Possible causes must be clearly labeled as possibilities.
- Do not claim a disease is confirmed from an image alone.
- Mention when the image is insufficient for reliable diagnosis.
"""
}

# --------------------------------------------------
# ROUTES
# --------------------------------------------------

@app.get("/")
def home():
    return {"message": "Pic2Data API is running!"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "ai_configured": client is not None,
        "provider": "Groq",
        "model": MODEL,
        "available_modes": list(PROMPTS.keys()),
        "env_file_found": ENV_PATH.exists()
    }


# --------------------------------------------------
# IMAGE EXTRACTION
# --------------------------------------------------

@app.post("/api/generate")
async def generate_json(
    file: UploadFile = File(...),
    mode: str = Form("general")
):

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="Groq API key is not configured."
        )

    if mode not in PROMPTS:
        raise HTTPException(
            status_code=400,
            detail="Invalid extraction mode."
        )

    if file.content_type not in [
        "image/jpeg",
        "image/png",
        "image/webp"
    ]:
        raise HTTPException(
            status_code=400,
            detail="Only JPG, PNG and WEBP images are supported."
        )

    image_bytes = await file.read()

    if not image_bytes:
        raise HTTPException(
            status_code=400,
            detail="Uploaded image is empty."
        )

    if len(image_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=400,
            detail="Image size must be under 10 MB."
        )

    try:
        image = Image.open(BytesIO(image_bytes))
        image.verify()

        image = Image.open(BytesIO(image_bytes))
        image.load()

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Invalid or corrupted image."
        )

    try:
        encoded_image = base64.b64encode(
            image_bytes
        ).decode("utf-8")

        image_url = (
            f"data:{file.content_type};base64,{encoded_image}"
        )

        response = await client.chat.completions.create(
            model=MODEL,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": PROMPTS[mode]
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": image_url
                            }
                        }
                    ]
                }
            ],
            temperature=0.2,
            max_completion_tokens=2048,
            response_format={"type": "json_object"}
        )

        ai_text = response.choices[0].message.content

        if not ai_text:
            raise ValueError("Empty AI response.")

        result = json.loads(ai_text)

        return {
            "success": True,
            "filename": file.filename,
            "mode": mode,
            "provider": "Groq",
            "model": MODEL,
            "generated_at": datetime.now(
                timezone.utc
            ).isoformat(),
            "data": result
        }

    except AuthenticationError:
        raise HTTPException(
            status_code=502,
            detail="Groq authentication failed. Check your API key."
        )

    except json.JSONDecodeError:
        raise HTTPException(
            status_code=502,
            detail="AI returned invalid JSON."
        )

    except Exception as e:
        print("GROQ ERROR:", type(e).__name__, str(e))

        raise HTTPException(
            status_code=502,
            detail=f"AI processing failed: {type(e).__name__}: {str(e)}"
        )
