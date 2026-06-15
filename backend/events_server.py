"""
Events MCP Server — Campus Intelligence Dashboard
Provides tools for discovering campus events, searching by category/club, and viewing details.
Run with: uvicorn events_server:app --port 8003
"""

import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Events MCP Server",
    description="Campus events discovery, search, and detail tools",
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
# Data loading
# ---------------------------------------------------------------------------
DATA_PATH = Path(__file__).parent / "data" / "events.json"

with open(DATA_PATH, "r", encoding="utf-8") as f:
    events: list[dict] = json.load(f)

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class ToolInfo(BaseModel):
    name: str
    description: str
    method: str
    path: str
    parameters: list[dict]


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _match(text: str, query: str) -> bool:
    return query.lower() in text.lower()


def _parse_date(date_str: str) -> datetime:
    return datetime.strptime(date_str, "%Y-%m-%d")


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "events", "events_loaded": len(events)}


@app.get("/tools")
def list_tools() -> list[ToolInfo]:
    """List all available tools with descriptions and parameter info."""
    return [
        ToolInfo(
            name="get_upcoming_events",
            description="Get events happening in the next N days, optionally filtered by category.",
            method="GET",
            path="/tools/get_upcoming_events",
            parameters=[
                {"name": "days", "type": "integer", "required": False, "description": "Number of days to look ahead (default 7)"},
                {"name": "category", "type": "string", "required": False, "description": "Filter by category: Technical, Cultural, Sports, Workshop, Seminar, Hackathon"},
            ],
        ),
        ToolInfo(
            name="search_events",
            description="Search events by name, club, or keyword.",
            method="GET",
            path="/tools/search_events",
            parameters=[
                {"name": "query", "type": "string", "required": True, "description": "Search term"},
            ],
        ),
        ToolInfo(
            name="get_event_details",
            description="Get full details of a specific event by its ID.",
            method="GET",
            path="/tools/get_event_details",
            parameters=[
                {"name": "event_id", "type": "string", "required": True, "description": "Event ID (e.g. EVT001)"},
            ],
        ),
        ToolInfo(
            name="get_events_by_club",
            description="Get all events organized by a specific club.",
            method="GET",
            path="/tools/get_events_by_club",
            parameters=[
                {"name": "club_name", "type": "string", "required": True, "description": "Name of the club/organization"},
            ],
        ),
        ToolInfo(
            name="get_events_by_category",
            description="Get all events in a specific category.",
            method="GET",
            path="/tools/get_events_by_category",
            parameters=[
                {"name": "category", "type": "string", "required": True, "description": "Category: Technical, Cultural, Sports, Workshop, Seminar, Hackathon"},
            ],
        ),
    ]


@app.get("/tools/get_upcoming_events")
def get_upcoming_events(
    days: int = Query(7, ge=1, le=365, description="Number of days to look ahead"),
    category: Optional[str] = Query(None, description="Filter by category"),
) -> dict:
    """Get events happening in the next N days, optionally filtered by category."""
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = today + timedelta(days=days)

    results: list[dict] = []
    for evt in events:
        evt_date = _parse_date(evt["date"])
        if today <= evt_date <= cutoff:
            if category and not _match(evt["category"], category):
                continue
            results.append(evt)

    results.sort(key=lambda e: e["date"])
    return {
        "from_date": today.strftime("%Y-%m-%d"),
        "to_date": cutoff.strftime("%Y-%m-%d"),
        "category_filter": category,
        "count": len(results),
        "events": results,
    }


@app.get("/tools/search_events")
def search_events(
    query: str = Query(..., description="Search term"),
) -> dict:
    """Search events by name, club, or keyword."""
    results = [
        evt for evt in events
        if _match(evt["title"], query)
        or _match(evt["description"], query)
        or _match(evt["club_name"], query)
        or _match(evt["category"], query)
        or _match(evt["venue"], query)
    ]
    return {"query": query, "count": len(results), "events": results}


@app.get("/tools/get_event_details")
def get_event_details(
    event_id: str = Query(..., description="Event ID"),
) -> dict:
    """Get full details of a specific event."""
    for evt in events:
        if evt["id"].lower() == event_id.lower():
            spots_left = evt["max_participants"] - evt["current_participants"]
            return {
                **evt,
                "spots_remaining": spots_left,
                "is_full": spots_left <= 0,
            }
    return {"error": f"Event with ID '{event_id}' not found"}


@app.get("/tools/get_events_by_club")
def get_events_by_club(
    club_name: str = Query(..., description="Club name"),
) -> dict:
    """Get all events organized by a specific club."""
    results = [evt for evt in events if _match(evt["club_name"], club_name)]
    return {"club_name": club_name, "count": len(results), "events": results}


@app.get("/tools/get_events_by_category")
def get_events_by_category(
    category: str = Query(..., description="Event category"),
) -> dict:
    """Get all events in a specific category."""
    results = [evt for evt in events if evt["category"].lower() == category.lower()]
    results.sort(key=lambda e: e["date"])
    return {"category": category, "count": len(results), "events": results}


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8003)
