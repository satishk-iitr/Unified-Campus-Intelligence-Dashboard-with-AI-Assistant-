"""
Academics MCP Server — Campus Intelligence Dashboard
Provides tools for searching courses, faculty info, exam schedules, and the academic calendar.
Run with: uvicorn academics_server:app --port 8004
"""

import json
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Academics MCP Server",
    description="Campus academic information — courses, faculty, exams, and calendar",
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
DATA_PATH = Path(__file__).parent / "data" / "academics.json"

with open(DATA_PATH, "r", encoding="utf-8") as f:
    academics_data: dict = json.load(f)

courses: list[dict] = academics_data["courses"]
faculty: list[dict] = academics_data["faculty"]
exam_schedule: list[dict] = academics_data["exam_schedule"]
academic_calendar: list[dict] = academics_data["academic_calendar"]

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


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "service": "academics",
        "courses_loaded": len(courses),
        "faculty_loaded": len(faculty),
        "exams_loaded": len(exam_schedule),
    }


@app.get("/tools")
def list_tools() -> list[ToolInfo]:
    """List all available tools with descriptions and parameter info."""
    return [
        ToolInfo(
            name="search_courses",
            description="Search courses by name, code, or keyword. Optionally filter by department.",
            method="GET",
            path="/tools/search_courses",
            parameters=[
                {"name": "query", "type": "string", "required": True, "description": "Search term for course name, code, or description"},
                {"name": "department", "type": "string", "required": False, "description": "Filter by department name"},
            ],
        ),
        ToolInfo(
            name="get_course_schedule",
            description="Get the class schedule (day, time, room) for a specific course.",
            method="GET",
            path="/tools/get_course_schedule",
            parameters=[
                {"name": "course_code", "type": "string", "required": True, "description": "Course code (e.g. CS201)"},
            ],
        ),
        ToolInfo(
            name="get_faculty_info",
            description="Get detailed information about a faculty member.",
            method="GET",
            path="/tools/get_faculty_info",
            parameters=[
                {"name": "name", "type": "string", "required": True, "description": "Faculty member's name (partial match supported)"},
            ],
        ),
        ToolInfo(
            name="get_exam_schedule",
            description="Get exam schedule, optionally filtered by course code.",
            method="GET",
            path="/tools/get_exam_schedule",
            parameters=[
                {"name": "course_code", "type": "string", "required": False, "description": "Filter by course code (e.g. CS201)"},
            ],
        ),
        ToolInfo(
            name="get_academic_calendar",
            description="Get important academic dates — holidays, exams, registration deadlines, and events.",
            method="GET",
            path="/tools/get_academic_calendar",
            parameters=[],
        ),
        ToolInfo(
            name="get_department_courses",
            description="Get all courses offered by a specific department.",
            method="GET",
            path="/tools/get_department_courses",
            parameters=[
                {"name": "department", "type": "string", "required": True, "description": "Department name (e.g. Computer Science)"},
            ],
        ),
    ]


@app.get("/tools/search_courses")
def search_courses(
    query: str = Query(..., description="Search term for course name, code, or description"),
    department: Optional[str] = Query(None, description="Filter by department"),
) -> dict:
    """Search courses by name, code, or keyword. Optionally filter by department."""
    results = [
        c for c in courses
        if _match(c["name"], query)
        or _match(c["code"], query)
        or _match(c["description"], query)
        or _match(c["instructor"], query)
    ]
    if department:
        results = [c for c in results if _match(c["department"], department)]
    return {"query": query, "department_filter": department, "count": len(results), "results": results}


@app.get("/tools/get_course_schedule")
def get_course_schedule(
    course_code: str = Query(..., description="Course code"),
) -> dict:
    """Get the class schedule for a specific course."""
    for c in courses:
        if c["code"].lower() == course_code.lower():
            return {
                "course_code": c["code"],
                "course_name": c["name"],
                "instructor": c["instructor"],
                "schedule": c["schedule"],
                "credits": c["credits"],
                "enrollment": f"{c['current_enrollment']}/{c['max_enrollment']}",
            }
    return {"error": f"Course with code '{course_code}' not found"}


@app.get("/tools/get_faculty_info")
def get_faculty_info(
    name: str = Query("", description="Faculty member's name"),
) -> dict:
    """Get detailed information about a faculty member."""
    if not name.strip():
        return {"found": True, "count": len(faculty), "faculty": faculty}
    results = [f for f in faculty if _match(f["name"], name)]
    if not results:
        return {"error": f"No faculty found matching '{name}'"}
    if len(results) == 1:
        return {"found": True, "faculty": results[0]}
    return {"found": True, "count": len(results), "faculty": results}


@app.get("/tools/get_exam_schedule")
def get_exam_schedule(
    course_code: Optional[str] = Query(None, description="Filter by course code"),
) -> dict:
    """Get exam schedule, optionally filtered by course code."""
    if course_code:
        results = [e for e in exam_schedule if e["course_code"].lower() == course_code.lower()]
        return {"course_code": course_code, "count": len(results), "exams": results}
    # Return all, sorted by date
    sorted_exams = sorted(exam_schedule, key=lambda e: e["date"])
    return {"count": len(sorted_exams), "exams": sorted_exams}


@app.get("/tools/get_academic_calendar")
def get_academic_calendar() -> dict:
    """Get important academic dates — holidays, exams, registration deadlines, and events."""
    sorted_calendar = sorted(academic_calendar, key=lambda e: e["date"])
    return {"count": len(sorted_calendar), "calendar": sorted_calendar}


@app.get("/tools/get_department_courses")
def get_department_courses(
    department: str = Query(..., description="Department name"),
) -> dict:
    """Get all courses offered by a specific department."""
    results = [c for c in courses if _match(c["department"], department)]
    return {"department": department, "count": len(results), "courses": results}


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8004)
