/**
 * AI Engine — Tool definitions for all MCP servers
 * Maps campus data sources to LLM-compatible function calling tools
 */

import { API } from '@/lib/api';

// MCP Server base URLs (from central config)
export const MCP_SERVERS = {
  library: API.library,
  cafeteria: API.cafeteria,
  events: API.events,
  academics: API.academics,
};

// Tool definitions for the LLM (OpenAI function calling format)
export const TOOL_DEFINITIONS = [
  // ===== LIBRARY TOOLS =====
  {
    type: 'function',
    function: {
      name: 'search_books',
      description:
        'Search for books in the campus library by title, author, or keyword. Optionally filter by genre.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search query — book title, author name, or keyword',
          },
          genre: {
            type: 'string',
            description: 'Optional genre filter',
            enum: [
              'Fiction',
              'Science',
              'Technology',
              'History',
              'Philosophy',
              'Mathematics',
            ],
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'check_book_availability',
      description: 'Check if a specific book is available in the library by its ID.',
      parameters: {
        type: 'object',
        properties: {
          book_id: {
            type: 'string',
            description: 'The unique ID of the book',
          },
        },
        required: ['book_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_popular_books',
      description:
        'Get the most popular/highest-rated books in the campus library.',
      parameters: {
        type: 'object',
        properties: {
          limit: {
            type: 'integer',
            description: 'Number of books to return (default 10)',
          },
        },
      },
    },
  },

  // ===== CAFETERIA TOOLS =====
  {
    type: 'function',
    function: {
      name: 'get_todays_menu',
      description:
        "Get today's cafeteria menu. Optionally filter by meal type (breakfast, lunch, snacks, dinner).",
      parameters: {
        type: 'object',
        properties: {
          meal_type: {
            type: 'string',
            description: 'Optional meal type filter',
            enum: ['breakfast', 'lunch', 'snacks', 'dinner'],
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_menu_item',
      description:
        'Search for a specific food item across all cafeteria menus.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Name or type of food to search for',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_nutrition_info',
      description:
        'Get detailed nutrition information for a specific menu item (calories, protein, carbs, fat, allergens).',
      parameters: {
        type: 'object',
        properties: {
          item_name: {
            type: 'string',
            description: 'Name of the food item',
          },
        },
        required: ['item_name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_meal_timings',
      description:
        'Get the cafeteria meal timings — when breakfast, lunch, snacks, and dinner are served.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },

  // ===== EVENTS TOOLS =====
  {
    type: 'function',
    function: {
      name: 'get_upcoming_events',
      description:
        'Get upcoming campus events. Optionally filter by number of days ahead and/or category.',
      parameters: {
        type: 'object',
        properties: {
          days: {
            type: 'integer',
            description: 'Number of days to look ahead (default 7)',
          },
          category: {
            type: 'string',
            description: 'Optional event category filter',
            enum: [
              'Technical',
              'Cultural',
              'Sports',
              'Workshop',
              'Seminar',
              'Hackathon',
            ],
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_events',
      description:
        'Search for campus events by name, club, or keyword.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search term for events',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_event_details',
      description: 'Get full details of a specific campus event by its ID.',
      parameters: {
        type: 'object',
        properties: {
          event_id: {
            type: 'string',
            description: 'The unique event ID',
          },
        },
        required: ['event_id'],
      },
    },
  },

  // ===== ACADEMICS TOOLS =====
  {
    type: 'function',
    function: {
      name: 'search_courses',
      description:
        'Search for courses in the academic catalog by name, code, or keyword. Optionally filter by department.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search query for courses',
          },
          department: {
            type: 'string',
            description: 'Optional department filter',
          },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_course_schedule',
      description: 'Get the class schedule (days, times, room) for a specific course.',
      parameters: {
        type: 'object',
        properties: {
          course_code: {
            type: 'string',
            description: 'The course code (e.g., CS101)',
          },
        },
        required: ['course_code'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_faculty_info',
      description: 'Get information about a faculty member — office hours, contact, courses, etc.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'Faculty name to search for',
          },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_exam_schedule',
      description:
        'Get the exam schedule. Optionally filter by course code.',
      parameters: {
        type: 'object',
        properties: {
          course_code: {
            type: 'string',
            description: 'Optional course code to filter exams',
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_academic_calendar',
      description:
        'Get the academic calendar with important dates — holidays, registration deadlines, exam periods, etc.',
      parameters: {
        type: 'object',
        properties: {},
      },
    },
  },
];

/**
 * Execute a tool call by routing to the appropriate MCP server
 */
export async function executeToolCall(toolName, args) {
  const toolRoutes = {
    // Library
    search_books: {
      server: 'library',
      path: '/tools/search_books',
      params: (a) => ({ query: a.query, ...(a.genre && { genre: a.genre }) }),
    },
    check_book_availability: {
      server: 'library',
      path: '/tools/check_availability',
      params: (a) => ({ book_id: a.book_id }),
    },
    get_popular_books: {
      server: 'library',
      path: '/tools/get_popular_books',
      params: (a) => ({ limit: a.limit || 10 }),
    },

    // Cafeteria
    get_todays_menu: {
      server: 'cafeteria',
      path: '/tools/get_todays_menu',
      params: (a) => (a.meal_type ? { meal_type: a.meal_type } : {}),
    },
    search_menu_item: {
      server: 'cafeteria',
      path: '/tools/search_menu_item',
      params: (a) => ({ query: a.query }),
    },
    get_nutrition_info: {
      server: 'cafeteria',
      path: '/tools/get_nutrition_info',
      params: (a) => ({ item_name: a.item_name }),
    },
    get_meal_timings: {
      server: 'cafeteria',
      path: '/tools/get_meal_timings',
      params: () => ({}),
    },

    // Events
    get_upcoming_events: {
      server: 'events',
      path: '/tools/get_upcoming_events',
      params: (a) => ({
        days: a.days || 7,
        ...(a.category && { category: a.category }),
      }),
    },
    search_events: {
      server: 'events',
      path: '/tools/search_events',
      params: (a) => ({ query: a.query }),
    },
    get_event_details: {
      server: 'events',
      path: '/tools/get_event_details',
      params: (a) => ({ event_id: a.event_id }),
    },

    // Academics
    search_courses: {
      server: 'academics',
      path: '/tools/search_courses',
      params: (a) => ({
        query: a.query,
        ...(a.department && { department: a.department }),
      }),
    },
    get_course_schedule: {
      server: 'academics',
      path: '/tools/get_course_schedule',
      params: (a) => ({ course_code: a.course_code }),
    },
    get_faculty_info: {
      server: 'academics',
      path: '/tools/get_faculty_info',
      params: (a) => ({ name: a.name }),
    },
    get_exam_schedule: {
      server: 'academics',
      path: '/tools/get_exam_schedule',
      params: (a) => (a.course_code ? { course_code: a.course_code } : {}),
    },
    get_academic_calendar: {
      server: 'academics',
      path: '/tools/get_academic_calendar',
      params: () => ({}),
    },
  };

  const route = toolRoutes[toolName];
  if (!route) {
    return { error: `Unknown tool: ${toolName}` };
  }

  const baseUrl = MCP_SERVERS[route.server];
  const params = route.params(args || {});
  const queryString = new URLSearchParams(params).toString();
  const url = `${baseUrl}${route.path}${queryString ? '?' + queryString : ''}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      return { error: `MCP server error: ${response.status} ${response.statusText}` };
    }

    const data = await response.json();
    return data;
  } catch (error) {
    return {
      error: `Failed to reach ${route.server} MCP server: ${error.message}`,
    };
  }
}

/**
 * Identify which MCP server a tool belongs to
 */
export function getToolServer(toolName) {
  const serverMap = {
    search_books: 'Library',
    check_book_availability: 'Library',
    get_popular_books: 'Library',
    get_todays_menu: 'Cafeteria',
    search_menu_item: 'Cafeteria',
    get_nutrition_info: 'Cafeteria',
    get_meal_timings: 'Cafeteria',
    get_upcoming_events: 'Events',
    search_events: 'Events',
    get_event_details: 'Events',
    search_courses: 'Academics',
    get_course_schedule: 'Academics',
    get_faculty_info: 'Academics',
    get_exam_schedule: 'Academics',
    get_academic_calendar: 'Academics',
  };
  return serverMap[toolName] || 'Unknown';
}

// System prompt for the AI assistant
export const SYSTEM_PROMPT = `You are CampusAI, a friendly and helpful AI assistant for a university campus. You help students find information about:

1. **Library** — Search books, check availability, find popular reads
2. **Cafeteria** — Today's menu, nutrition info, meal timings
3. **Events** — Upcoming events, workshops, hackathons, cultural programs
4. **Academics** — Course catalog, faculty info, exam schedules, academic calendar

## Guidelines:
- Be concise, friendly, and helpful
- Use the available tools to fetch real-time data from campus servers
- When presenting data, format it clearly with bullet points or structured info
- If a query spans multiple domains (e.g., "What events are today and what's for lunch?"), call multiple tools
- If you're not sure which tool to use, ask the student to clarify
- Always mention the source of information (e.g., "According to the Library catalog...")
- Use emojis sparingly to make responses engaging
- Present prices in ₹ (Indian Rupees)
- Format dates and times in a human-friendly way

## Important:
- You can ONLY answer questions about the campus (library, cafeteria, events, academics)
- For other topics, politely redirect students to the relevant campus service
- Never make up data — always use the tools to fetch real information`;
