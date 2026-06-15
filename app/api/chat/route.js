import { TOOL_DEFINITIONS, SYSTEM_PROMPT, executeToolCall, getToolServer } from '@/lib/aiEngine';

export async function POST(request) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages)) {
      return Response.json({ error: 'Messages array is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;
    const provider = process.env.GEMINI_API_KEY ? 'gemini' : 'openai';

    if (!apiKey) {
      // Fallback: simulate AI responses without an API key for demo
      return handleFallbackResponse(messages);
    }

    if (provider === 'gemini') {
      return handleGeminiRequest(messages, apiKey);
    } else {
      return handleOpenAIRequest(messages, apiKey);
    }
  } catch (error) {
    console.error('Chat API error:', error);
    return Response.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// ===== GEMINI PROVIDER =====
// Models to try in order (fallback chain for rate limits)
const GEMINI_MODELS = [
  'gemini-3.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
];

async function callGeminiAPI(body, apiKey, model) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify(body),
    }
  );
  return response;
}

async function handleGeminiRequest(messages, apiKey) {
  const geminiMessages = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  // Convert tool definitions to Gemini format
  const geminiTools = [
    {
      functionDeclarations: TOOL_DEFINITIONS.map((t) => ({
        name: t.function.name,
        description: t.function.description,
        parameters: t.function.parameters,
      })),
    },
  ];

  const body = {
    contents: [
      { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
      { role: 'model', parts: [{ text: 'Understood! I am CampusAI, ready to help students with library, cafeteria, events, and academics queries. I will use the available tools to fetch real-time data.' }] },
      ...geminiMessages,
    ],
    tools: geminiTools,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048,
    },
  };

  // Try each model until one works
  let response = null;
  let usedModel = GEMINI_MODELS[0];

  for (const model of GEMINI_MODELS) {
    usedModel = model;
    response = await callGeminiAPI(body, apiKey, model);

    if (response.ok) break;

    // If rate limited (429), wait briefly and try next model
    if (response.status === 429) {
      console.log(`Rate limited on ${model}, trying next model...`);
      await new Promise((r) => setTimeout(r, 1000));
      continue;
    }

    // For other errors, log and try next
    const errText = await response.text();
    console.error(`Gemini error (${model}):`, errText);
    continue;
  }

  if (!response || !response.ok) {
    console.error('All Gemini models failed, falling back to keyword mode');
    return handleFallbackResponse(messages);
  }

  let data = await response.json();
  let candidate = data.candidates?.[0];
  let parts = candidate?.content?.parts || [];

  // Check for function calls
  const toolCalls = [];
  const functionCallParts = parts.filter((p) => p.functionCall);

  if (functionCallParts.length > 0) {
    // Execute all tool calls
    const functionResponses = [];
    for (const part of functionCallParts) {
      const { name, args } = part.functionCall;
      const server = getToolServer(name);
      toolCalls.push({ name, args, server });

      const result = await executeToolCall(name, args);
      functionResponses.push({
        functionResponse: {
          name,
          response: result,
        },
      });
    }

    // Send tool results back to Gemini
    body.contents.push({
      role: 'model',
      parts: functionCallParts,
    });
    body.contents.push({
      role: 'user',
      parts: functionResponses,
    });

    // Try sending tool results with the same model that worked
    response = await callGeminiAPI(body, apiKey, usedModel);

    if (!response.ok) {
      // If this model is now rate limited, try others
      for (const model of GEMINI_MODELS) {
        if (model === usedModel) continue;
        response = await callGeminiAPI(body, apiKey, model);
        if (response.ok) break;
      }
    }

    if (!response.ok) {
      console.error('Gemini tool response failed, falling back');
      return handleFallbackResponse(messages);
    }

    data = await response.json();
    candidate = data.candidates?.[0];
    parts = candidate?.content?.parts || [];
  }

  const textContent = parts
    .filter((p) => p.text)
    .map((p) => p.text)
    .join('\n');

  return Response.json({
    message: textContent || 'I apologize, I could not generate a response. Please try again.',
    toolCalls,
  });
}

// ===== OPENAI PROVIDER =====
async function handleOpenAIRequest(messages, apiKey) {
  const openaiMessages = [
    { role: 'system', content: SYSTEM_PROMPT },
    ...messages,
  ];

  let response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: openaiMessages,
      tools: TOOL_DEFINITIONS,
      tool_choice: 'auto',
      temperature: 0.7,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('OpenAI API error:', errText);
    return Response.json({ error: 'LLM API error', details: errText }, { status: 502 });
  }

  let data = await response.json();
  let choice = data.choices?.[0];
  const toolCalls = [];

  // Handle tool calls loop
  if (choice?.message?.tool_calls) {
    const toolCallMessages = [];

    for (const tc of choice.message.tool_calls) {
      const name = tc.function.name;
      const args = JSON.parse(tc.function.arguments || '{}');
      const server = getToolServer(name);
      toolCalls.push({ name, args, server });

      const result = await executeToolCall(name, args);

      toolCallMessages.push({
        role: 'tool',
        tool_call_id: tc.id,
        content: JSON.stringify(result),
      });
    }

    // Send tool results back
    openaiMessages.push(choice.message);
    openaiMessages.push(...toolCallMessages);

    response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: openaiMessages,
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return Response.json({ error: 'LLM API error', details: errText }, { status: 502 });
    }

    data = await response.json();
    choice = data.choices?.[0];
  }

  return Response.json({
    message: choice?.message?.content || 'I apologize, I could not generate a response.',
    toolCalls,
  });
}

// ===== FALLBACK (No API Key) =====
// Smart keyword-based routing that still calls MCP servers
async function handleFallbackResponse(messages) {
  const lastMessage = messages[messages.length - 1]?.content?.toLowerCase() || '';
  const toolCalls = [];
  let responseText = '';

  try {
    if (lastMessage.includes('book') || lastMessage.includes('library') || lastMessage.includes('read')) {
      const query = extractQuery(lastMessage, ['book', 'library', 'read', 'find', 'search', 'available']);
      const result = await executeToolCall('search_books', { query: query || 'popular' });
      toolCalls.push({ name: 'search_books', args: { query: query || 'popular' }, server: 'Library' });

      if (result.results && result.results.length > 0) {
        responseText = ` Here's what I found in the library:\n\n`;
        result.results.slice(0, 5).forEach((book) => {
          const avail = book.available ? ' Available' : ' Checked out';
          responseText += `• **${book.title}** by ${book.author} — ${avail} (${book.available_copies}/${book.total_copies} copies)\n`;
        });
      } else if (result.error) {
        responseText = ` I couldn't reach the Library server. Please make sure the backend is running.\n\nError: ${result.error}`;
      } else {
        responseText = ` No books found matching your query. Try a different search term!`;
      }
    } else if (lastMessage.includes('menu') || lastMessage.includes('food') || lastMessage.includes('eat') || lastMessage.includes('lunch') || lastMessage.includes('dinner') || lastMessage.includes('breakfast') || lastMessage.includes('cafeteria') || lastMessage.includes('snack')) {
      let mealType = null;
      if (lastMessage.includes('breakfast')) mealType = 'breakfast';
      else if (lastMessage.includes('lunch')) mealType = 'lunch';
      else if (lastMessage.includes('dinner')) mealType = 'dinner';
      else if (lastMessage.includes('snack')) mealType = 'snacks';

      const result = await executeToolCall('get_todays_menu', { meal_type: mealType });
      toolCalls.push({ name: 'get_todays_menu', args: { meal_type: mealType }, server: 'Cafeteria' });

      if (result.menu || result.meals) {
        const meals = result.menu || result.meals;
        responseText = ` **Today's Cafeteria Menu**\n\n`;
        if (typeof meals === 'object' && !Array.isArray(meals)) {
          Object.entries(meals).forEach(([meal, items]) => {
            if (items && (Array.isArray(items) ? items.length > 0 : true)) {
              responseText += `**${meal.charAt(0).toUpperCase() + meal.slice(1)}:**\n`;
              const itemList = Array.isArray(items) ? items : (items.items || []);
              itemList.slice(0, 4).forEach((item) => {
                const diet = item.is_vegetarian ? '' : '';
                responseText += `${diet} ${item.name} — ₹${item.price} (${item.calories} cal)\n`;
              });
              responseText += '\n';
            }
          });
        } else if (Array.isArray(meals)) {
          meals.slice(0, 6).forEach((item) => {
            const diet = item.is_vegetarian ? '' : '';
            responseText += `${diet} ${item.name} — ₹${item.price} (${item.calories} cal)\n`;
          });
        }
      } else if (result.error) {
        responseText = ` I couldn't reach the Cafeteria server. Please make sure the backend is running.\n\nError: ${result.error}`;
      } else {
        responseText = ` No menu data available for today.`;
      }
    } else if (lastMessage.includes('event') || lastMessage.includes('fest') || lastMessage.includes('hackathon') || lastMessage.includes('workshop') || lastMessage.includes('seminar') || lastMessage.includes('club')) {
      const result = await executeToolCall('get_upcoming_events', { days: 30 });
      toolCalls.push({ name: 'get_upcoming_events', args: { days: 30 }, server: 'Events' });

      if (result.events && result.events.length > 0) {
        responseText = ` **Upcoming Campus Events:**\n\n`;
        result.events.slice(0, 5).forEach((event) => {
          const date = new Date(event.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
          const free = event.is_free ? ' Free' : ` ₹${event.fee}`;
          responseText += `• **${event.title}** — ${date} at ${event.venue}\n  ${event.club_name} | ${event.category} | ${free}\n\n`;
        });
      } else if (result.error) {
        responseText = ` I couldn't reach the Events server. Please make sure the backend is running.\n\nError: ${result.error}`;
      } else {
        responseText = ` No upcoming events found in the next 30 days.`;
      }
    } else if (lastMessage.includes('course') || lastMessage.includes('class') || lastMessage.includes('subject') || lastMessage.includes('professor') || lastMessage.includes('faculty') || lastMessage.includes('exam') || lastMessage.includes('academic') || lastMessage.includes('schedule')) {
      if (lastMessage.includes('exam')) {
        const result = await executeToolCall('get_exam_schedule', {});
        toolCalls.push({ name: 'get_exam_schedule', args: {}, server: 'Academics' });

        if (result.exams && result.exams.length > 0) {
          responseText = ` **Upcoming Exams:**\n\n`;
          result.exams.slice(0, 6).forEach((exam) => {
            const date = new Date(exam.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
            responseText += `• **${exam.course_name}** (${exam.course_code}) — ${date} at ${exam.time}\n  Venue: ${exam.venue} | ${exam.type} | ${exam.duration}\n\n`;
          });
        } else if (result.error) {
          responseText = ` I couldn't reach the Academics server.\n\nError: ${result.error}`;
        }
      } else if (lastMessage.includes('faculty') || lastMessage.includes('professor')) {
        const query = extractQuery(lastMessage, ['faculty', 'professor', 'teacher', 'info', 'about', 'find']);
        const result = await executeToolCall('get_faculty_info', { name: query || '' });
        toolCalls.push({ name: 'get_faculty_info', args: { name: query || '' }, server: 'Academics' });

        const fData = result.faculty;
        const fList = Array.isArray(fData) ? fData : fData ? [fData] : [];
        if (fList.length > 0) {
          responseText = ` **Faculty Information:**\n\n`;
          fList.slice(0, 4).forEach((f) => {
            responseText += `• **${f.name}** — ${f.designation}, ${f.department}\n   ${f.email} |  Office: ${f.office_hours}\n\n`;
          });
        } else if (result.error) {
          responseText = ` Could not reach the Academics server.\n\nError: ${result.error}`;
        }
      } else {
        const query = extractQuery(lastMessage, ['course', 'class', 'subject', 'find', 'search', 'about']);
        const result = await executeToolCall('search_courses', { query: query || '' });
        toolCalls.push({ name: 'search_courses', args: { query: query || '' }, server: 'Academics' });

        if (result.results && result.results.length > 0) {
          responseText = ` **Courses Found:**\n\n`;
          result.results.slice(0, 5).forEach((c) => {
            responseText += `• **${c.name}** (${c.code}) — ${c.department}\n  Instructor: ${c.instructor} | Credits: ${c.credits} | Enrolled: ${c.current_enrollment}/${c.max_enrollment}\n\n`;
          });
        } else if (result.error) {
          responseText = ` Could not reach the Academics server.\n\nError: ${result.error}`;
        }
      }
    } else if (lastMessage.includes('hello') || lastMessage.includes('hi') || lastMessage.includes('hey')) {
      responseText = ` Hello! I'm **CampusAI**, your campus intelligence assistant!\n\nI can help you with:\n\n **Library** — Search books, check availability\n **Cafeteria** — Today's menu, nutrition info\n **Events** — Upcoming events, workshops, hackathons\n **Academics** — Courses, faculty, exam schedules\n\nJust ask me anything about campus life!`;
    } else if (lastMessage.includes('timing') || lastMessage.includes('when') || lastMessage.includes('time') || lastMessage.includes('open')) {
      const result = await executeToolCall('get_meal_timings', {});
      toolCalls.push({ name: 'get_meal_timings', args: {}, server: 'Cafeteria' });

      if (result.timings || result.meal_timings) {
        const timings = result.timings || result.meal_timings;
        responseText = ` **Cafeteria Timings:**\n\n`;
        Object.entries(timings).forEach(([meal, time]) => {
          responseText += `• **${meal.charAt(0).toUpperCase() + meal.slice(1)}:** ${time}\n`;
        });
      } else if (result.error) {
        responseText = ` Could not fetch timings.\n\nError: ${result.error}`;
      }
    } else {
      responseText = ` I'm not sure what you're looking for. I can help with:\n\n **Library** — "Search for Python books", "Is Clean Code available?"\n **Cafeteria** — "What's for lunch?", "Show me today's menu"\n **Events** — "Any hackathons coming up?", "Show upcoming events"\n **Academics** — "Find CS courses", "When are exams?"\n\nTry asking about one of these topics!`;
    }
  } catch (error) {
    responseText = ` An error occurred: ${error.message}. Please make sure the backend MCP servers are running.`;
  }

  return Response.json({
    message: responseText,
    toolCalls,
    fallbackMode: true,
  });
}

function extractQuery(text, stopWords) {
  const words = text.split(/\s+/).filter((w) => !stopWords.includes(w) && w.length > 2);
  return words.join(' ').trim() || '';
}
