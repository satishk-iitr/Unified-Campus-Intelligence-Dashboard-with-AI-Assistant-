'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Zap,
  BookOpen,
  ChefHat,
  Calendar,
  GraduationCap,
  Loader2,
} from 'lucide-react';

const serverIcons = {
  Library: BookOpen,
  Cafeteria: ChefHat,
  Events: Calendar,
  Academics: GraduationCap,
};

const serverColors = {
  Library: 'purple',
  Cafeteria: 'amber',
  Events: 'cyan',
  Academics: 'emerald',
};

const suggestedQueries = [
  ' Is "Clean Code" available?',
  " What's for lunch today?",
  ' Any hackathons coming up?',
  ' Show CS courses',
  ' When are exams?',
  '⏰ Cafeteria timings',
];

export default function ChatPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        " Hi! I'm **CampusAI**, your campus intelligence assistant!\n\nAsk me anything about the library, cafeteria, events, or academics. Try one of the suggestions below!",
      toolCalls: [],
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const sendMessage = async (text) => {
    const messageText = text || input.trim();
    if (!messageText || isLoading) return;

    const userMessage = { role: 'user', content: messageText };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages
            .filter((m) => m.role !== 'system')
            .map((m) => ({
              role: m.role,
              content: m.content,
            })),
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.message,
            toolCalls: data.toolCalls || [],
            fallbackMode: data.fallbackMode,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: ` Sorry, I encountered an error: ${data.error || 'Unknown error'}. Please try again.`,
            toolCalls: [],
          },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: ` Network error: Could not reach the server. Please make sure the application is running.`,
          toolCalls: [],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const formatMessage = (text) => {
    if (!text) return '';
    // Basic markdown-like formatting
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br />');
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        className={`chat-fab ${isOpen ? 'active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'Close chat' : 'Open CampusAI chat'}
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="chat-panel animate-scale-in">
          {/* Header */}
          <div className="chat-header">
            <div className="chat-avatar">
              <Bot size={20} />
            </div>
            <div className="chat-header-info">
              <h3>CampusAI Assistant</h3>
              <p>Online — Ready to help</p>
            </div>
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.map((msg, i) => (
              <div key={i}>
                {/* Tool call indicators */}
                {msg.toolCalls &&
                  msg.toolCalls.length > 0 &&
                  msg.toolCalls.map((tc, j) => {
                    const Icon = serverIcons[tc.server] || Zap;
                    const color = serverColors[tc.server] || 'purple';
                    return (
                      <div key={j} className="tool-call-card">
                        <div className="tool-label">
                          <Icon size={14} />
                          <span>{tc.name}</span>
                        </div>
                        <div className="tool-server">
                          <span className={`badge ${color}`} style={{ fontSize: '10px', padding: '1px 6px' }}>
                            {tc.server} MCP Server
                          </span>
                        </div>
                      </div>
                    );
                  })}

                {/* Message bubble */}
                <div className={`chat-message ${msg.role}`}>
                  <div
                    className="message-content"
                    dangerouslySetInnerHTML={{
                      __html: formatMessage(msg.content),
                    }}
                  />
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {isLoading && (
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions (only show if few messages) */}
          {messages.length <= 2 && !isLoading && (
            <div
              style={{
                padding: '0 12px 8px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
              }}
            >
              {suggestedQueries.map((q, i) => (
                <button
                  key={i}
                  className="quick-action"
                  onClick={() => sendMessage(q)}
                  style={{ fontSize: '11px', padding: '5px 10px' }}
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="chat-input-area">
            <input
              ref={inputRef}
              type="text"
              placeholder="Ask about library, cafeteria, events..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              aria-label="Type your message"
            />
            <button
              className="chat-send-btn"
              onClick={() => sendMessage()}
              disabled={!input.trim() || isLoading}
              aria-label="Send message"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
