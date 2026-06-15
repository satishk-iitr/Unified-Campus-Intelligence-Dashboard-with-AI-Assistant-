"""
Cafeteria MCP Server — Campus Intelligence Dashboard
Provides tools for browsing menus, searching food items, and getting nutrition info.
Run with: uvicorn cafeteria_server:app --port 8002
"""

import json
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Cafeteria MCP Server",
    description="Campus cafeteria menu, nutrition, and meal timing tools",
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
DATA_PATH = Path(__file__).parent / "data" / "cafeteria.json"

with open(DATA_PATH, "r", encoding="utf-8") as f:
    cafeteria_data: dict = json.load(f)

DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
MEAL_TYPES = ["breakfast", "lunch", "snacks", "dinner"]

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

def _today() -> str:
    """Return current day-of-week name."""
    return DAYS_OF_WEEK[datetime.now().weekday()]


def _match(text: str, query: str) -> bool:
    return query.lower() in text.lower()


def _all_items() -> list[dict]:
    """Flatten all menu items across all days and meals, annotated with day & meal."""
    items: list[dict] = []
    for day, meals in cafeteria_data["days"].items():
        for meal_type, meal_items in meals.items():
            for item in meal_items:
                items.append({**item, "_day": day, "_meal": meal_type})
    return items


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "cafeteria", "days_loaded": len(cafeteria_data["days"])}


@app.get("/tools")
def list_tools() -> list[ToolInfo]:
    """List all available tools with descriptions and parameter info."""
    return [
        ToolInfo(
            name="get_todays_menu",
            description="Get today's cafeteria menu, optionally filtered by meal type.",
            method="GET",
            path="/tools/get_todays_menu",
            parameters=[
                {"name": "meal_type", "type": "string", "required": False, "description": "Filter by meal type: breakfast, lunch, snacks, or dinner"},
            ],
        ),
        ToolInfo(
            name="search_menu_item",
            description="Search for a specific dish across all days and meals.",
            method="GET",
            path="/tools/search_menu_item",
            parameters=[
                {"name": "query", "type": "string", "required": True, "description": "Dish name or keyword to search for"},
            ],
        ),
        ToolInfo(
            name="get_nutrition_info",
            description="Get detailed nutrition information for a specific menu item.",
            method="GET",
            path="/tools/get_nutrition_info",
            parameters=[
                {"name": "item_name", "type": "string", "required": True, "description": "Name of the menu item"},
            ],
        ),
        ToolInfo(
            name="get_meal_timings",
            description="Get the daily meal timing schedule for the cafeteria.",
            method="GET",
            path="/tools/get_meal_timings",
            parameters=[],
        ),
        ToolInfo(
            name="get_weekly_menu",
            description="Get the complete weekly menu for all days and meals.",
            method="GET",
            path="/tools/get_weekly_menu",
            parameters=[],
        ),
    ]


@app.get("/tools/get_todays_menu")
def get_todays_menu(
    meal_type: Optional[str] = Query(None, description="Filter by meal type: breakfast, lunch, snacks, dinner"),
) -> dict:
    """Get today's cafeteria menu. Optionally filter by meal type."""
    day = _today()
    day_menu = cafeteria_data["days"].get(day, {})

    if meal_type:
        meal_key = meal_type.lower()
        if meal_key not in MEAL_TYPES:
            return {"error": f"Invalid meal type. Choose from: {MEAL_TYPES}"}
        items = day_menu.get(meal_key, [])
        return {
            "day": day,
            "meal_type": meal_key,
            "timing": cafeteria_data["meal_timings"].get(meal_key, "N/A"),
            "items": items,
        }

    return {
        "day": day,
        "meal_timings": cafeteria_data["meal_timings"],
        "menu": day_menu,
    }


@app.get("/tools/search_menu_item")
def search_menu_item(
    query: str = Query(..., description="Dish name or keyword to search for"),
) -> dict:
    """Search for a specific dish across all days and meals."""
    results: list[dict] = []
    for item in _all_items():
        if _match(item["name"], query) or _match(item["description"], query):
            results.append({
                "day": item["_day"],
                "meal": item["_meal"],
                "id": item["id"],
                "name": item["name"],
                "description": item["description"],
                "price": item["price"],
                "is_vegetarian": item["is_vegetarian"],
                "is_vegan": item["is_vegan"],
                "rating": item["rating"],
            })
    return {"query": query, "count": len(results), "results": results}


@app.get("/tools/get_nutrition_info")
def get_nutrition_info(
    item_name: str = Query(..., description="Name of the menu item"),
) -> dict:
    """Get detailed nutrition information for a specific menu item."""
    for item in _all_items():
        if _match(item["name"], item_name):
            return {
                "name": item["name"],
                "description": item["description"],
                "price": item["price"],
                "nutrition": {
                    "calories": item["calories"],
                    "protein_g": item["protein"],
                    "carbs_g": item["carbs"],
                    "fat_g": item["fat"],
                },
                "dietary": {
                    "is_vegetarian": item["is_vegetarian"],
                    "is_vegan": item["is_vegan"],
                    "allergens": item["allergens"],
                },
                "available_on": item["_day"],
                "meal": item["_meal"],
                "rating": item["rating"],
            }
    return {"error": f"No menu item found matching '{item_name}'"}


@app.get("/tools/get_meal_timings")
def get_meal_timings() -> dict:
    """Get the daily meal timing schedule."""
    return {"meal_timings": cafeteria_data["meal_timings"]}


@app.get("/tools/get_weekly_menu")
def get_weekly_menu() -> dict:
    """Get the full weekly menu across all days and meals."""
    return {
        "meal_timings": cafeteria_data["meal_timings"],
        "weekly_menu": cafeteria_data["days"],
    }


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
