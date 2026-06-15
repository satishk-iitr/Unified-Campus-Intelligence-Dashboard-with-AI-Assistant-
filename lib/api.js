/**
 * API Configuration — Central URL config for all MCP server endpoints.
 *
 * Local development:  Uses separate localhost servers on ports 8001-8004 (via run_all.py).
 * Production:         Uses a single unified backend URL with path prefixes (via main.py).
 *
 * Set NEXT_PUBLIC_API_BASE_URL in your environment to point to the deployed backend.
 * Example: NEXT_PUBLIC_API_BASE_URL=https://campus-iq-backend.onrender.com
 */

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

export const API = {
  library: API_BASE ? `${API_BASE}/library` : 'http://localhost:8001',
  cafeteria: API_BASE ? `${API_BASE}/cafeteria` : 'http://localhost:8002',
  events: API_BASE ? `${API_BASE}/events` : 'http://localhost:8003',
  academics: API_BASE ? `${API_BASE}/academics` : 'http://localhost:8004',
};
