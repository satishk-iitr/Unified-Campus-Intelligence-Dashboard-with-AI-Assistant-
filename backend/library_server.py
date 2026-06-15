"""
Library MCP Server — Campus Intelligence Dashboard
Provides tools for searching books, checking availability, and browsing the library catalog.
Run with: uvicorn library_server:app --port 8001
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
    title="Library MCP Server",
    description="Campus library catalog search and availability tools",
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
DATA_PATH = Path(__file__).parent / "data" / "library.json"

with open(DATA_PATH, "r", encoding="utf-8") as f:
    books: list[dict] = json.load(f)

# ---------------------------------------------------------------------------
# Pydantic models
# ---------------------------------------------------------------------------

class Book(BaseModel):
    id: str
    title: str
    author: str
    isbn: str
    genre: str
    available: bool
    total_copies: int
    available_copies: int
    location: str
    rating: float
    published_year: int
    description: str


class ToolInfo(BaseModel):
    name: str
    description: str
    method: str
    path: str
    parameters: list[dict]


# ---------------------------------------------------------------------------
# Helper
# ---------------------------------------------------------------------------

def _match(text: str, query: str) -> bool:
    """Case-insensitive substring match."""
    return query.lower() in text.lower()


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "library", "books_loaded": len(books)}


@app.get("/tools")
def list_tools() -> list[ToolInfo]:
    """List all available tools with descriptions and parameter info."""
    return [
        ToolInfo(
            name="search_books",
            description="Search books by title, author, or keyword. Optionally filter by genre.",
            method="GET",
            path="/tools/search_books",
            parameters=[
                {"name": "query", "type": "string", "required": True, "description": "Search term for title/author/description"},
                {"name": "genre", "type": "string", "required": False, "description": "Filter by genre (Fiction/Science/Technology/History/Philosophy/Mathematics)"},
            ],
        ),
        ToolInfo(
            name="check_availability",
            description="Check whether a specific book is currently available for borrowing.",
            method="GET",
            path="/tools/check_availability",
            parameters=[
                {"name": "book_id", "type": "string", "required": True, "description": "The unique book ID (e.g. LIB001)"},
            ],
        ),
        ToolInfo(
            name="get_popular_books",
            description="Get the highest-rated books in the library.",
            method="GET",
            path="/tools/get_popular_books",
            parameters=[
                {"name": "limit", "type": "integer", "required": False, "description": "Number of books to return (default 10)"},
            ],
        ),
        ToolInfo(
            name="get_book_by_isbn",
            description="Look up a book by its ISBN number.",
            method="GET",
            path="/tools/get_book_by_isbn",
            parameters=[
                {"name": "isbn", "type": "string", "required": True, "description": "ISBN of the book"},
            ],
        ),
        ToolInfo(
            name="get_books_by_genre",
            description="Get all books belonging to a specific genre.",
            method="GET",
            path="/tools/get_books_by_genre",
            parameters=[
                {"name": "genre", "type": "string", "required": True, "description": "Genre name (Fiction/Science/Technology/History/Philosophy/Mathematics)"},
            ],
        ),
    ]


@app.get("/tools/search_books")
def search_books(
    query: str = Query(..., description="Search term for title, author, or description"),
    genre: Optional[str] = Query(None, description="Filter by genre"),
) -> dict:
    """Search books by title, author, or keyword. Optionally filter by genre."""
    results = [
        b for b in books
        if _match(b["title"], query) or _match(b["author"], query) or _match(b["description"], query)
    ]
    if genre:
        results = [b for b in results if b["genre"].lower() == genre.lower()]
    return {"query": query, "genre_filter": genre, "count": len(results), "results": results}


@app.get("/tools/check_availability")
def check_availability(
    book_id: str = Query(..., description="The unique book ID"),
) -> dict:
    """Check if a specific book is available for borrowing."""
    for b in books:
        if b["id"].lower() == book_id.lower():
            return {
                "book_id": b["id"],
                "title": b["title"],
                "available": b["available"],
                "total_copies": b["total_copies"],
                "available_copies": b["available_copies"],
                "location": b["location"],
            }
    return {"error": f"Book with ID '{book_id}' not found"}


@app.get("/tools/get_popular_books")
def get_popular_books(
    limit: int = Query(10, ge=1, le=50, description="Number of books to return"),
) -> dict:
    """Get the highest-rated books in the library."""
    sorted_books = sorted(books, key=lambda b: b["rating"], reverse=True)[:limit]
    return {"count": len(sorted_books), "results": sorted_books}


@app.get("/tools/get_book_by_isbn")
def get_book_by_isbn(
    isbn: str = Query(..., description="ISBN of the book"),
) -> dict:
    """Look up a book by its ISBN number."""
    for b in books:
        if b["isbn"] == isbn:
            return {"found": True, "book": b}
    return {"found": False, "error": f"No book found with ISBN '{isbn}'"}


@app.get("/tools/get_books_by_genre")
def get_books_by_genre(
    genre: str = Query(..., description="Genre name"),
) -> dict:
    """Get all books belonging to a specific genre."""
    results = [b for b in books if b["genre"].lower() == genre.lower()]
    return {"genre": genre, "count": len(results), "results": results}


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
