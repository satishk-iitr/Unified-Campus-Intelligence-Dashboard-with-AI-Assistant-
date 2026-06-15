"""
Unified Backend — Campus Intelligence Dashboard
Mounts all four MCP servers under a single FastAPI application for production deployment.

Local development: Use run_all.py to start individual servers on ports 8001-8004.
Production: Deploy this file as a single service (e.g., on Render).

Usage: uvicorn main:app --host 0.0.0.0 --port $PORT
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Import the individual server apps
from library_server import app as library_app
from cafeteria_server import app as cafeteria_app
from events_server import app as events_app
from academics_server import app as academics_app

# ---------------------------------------------------------------------------
# Unified App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="CampusIQ Unified Backend",
    description="Unified API gateway for the Campus Intelligence Dashboard. "
                "Mounts Library, Cafeteria, Events, and Academics MCP servers.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Health check for the unified server
# ---------------------------------------------------------------------------
@app.get("/")
def root():
    """Root health check."""
    return {
        "status": "healthy",
        "service": "CampusIQ Unified Backend",
        "servers": {
            "library": "/library",
            "cafeteria": "/cafeteria",
            "events": "/events",
            "academics": "/academics",
        },
    }

@app.get("/health")
def health():
    """Health check endpoint."""
    return {"status": "healthy", "service": "campus-iq-backend"}

# ---------------------------------------------------------------------------
# Mount sub-applications
# ---------------------------------------------------------------------------
app.mount("/library", library_app)
app.mount("/cafeteria", cafeteria_app)
app.mount("/events", events_app)
app.mount("/academics", academics_app)

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    import os
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
