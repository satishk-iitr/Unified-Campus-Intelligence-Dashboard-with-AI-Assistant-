'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  Filter,
  Tag,
  Ticket,
} from 'lucide-react';
import { API } from '@/lib/api';

const CATEGORIES = [
  'All',
  'Technical',
  'Cultural',
  'Sports',
  'Workshop',
  'Seminar',
  'Hackathon',
];

const CATEGORY_COLORS = {
  Technical: 'purple',
  Cultural: 'amber',
  Sports: 'emerald',
  Workshop: 'cyan',
  Seminar: 'purple',
  Hackathon: 'rose',
};

function SkeletonEventCard() {
  return (
    <div className="data-card">
      <div className="skeleton" style={{ width: '80%', height: 16 }} />
      <div className="skeleton" style={{ width: '50%', height: 14 }} />
      <div className="skeleton" style={{ width: '100%', height: 12 }} />
      <div className="skeleton" style={{ width: '60%', height: 12 }} />
    </div>
  );
}

function formatEventDate(dateStr) {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchEvents = useCallback(async (category) => {
    try {
      setLoading(true);
      setError(null);

      let url;
      if (category === 'All') {
        url = `${API.events}/tools/get_upcoming_events?days=90`;
      } else {
        url = `${API.events}/tools/get_events_by_category?category=${encodeURIComponent(category)}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch events');
      const data = await res.json();
      setEvents(Array.isArray(data) ? data : data?.events || []);
    } catch (err) {
      setError('Failed to load events. Please check if the Events server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents('All');
  }, [fetchEvents]);

  const handleCategoryClick = (category) => {
    setActiveCategory(category);
    fetchEvents(category);
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title"> Campus Events</h1>
        <p className="page-description">
          Discover workshops, hackathons, cultural fests, and more happening on campus.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="filter-bar">
        <Filter size={14} />
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`filter-chip ${activeCategory === cat ? 'active' : ''}`}
            onClick={() => handleCategoryClick(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card" role="alert">
          <p className="data-card-subtitle">{error}</p>
        </div>
      )}

      {/* Events Grid */}
      <div className="grid-3 stagger-children">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonEventCard key={i} />)
          : events.length > 0
          ? events.map((event, idx) => {
              const categoryColor =
                CATEGORY_COLORS[event.category] || 'purple';
              const isFree =
                event.fee === 0 ||
                event.fee === '0' ||
                event.price === 0 ||
                event.is_free === true ||
                (event.fee === undefined && event.price === undefined);

              return (
                <div className="data-card" key={event.id || idx}>
                  <div className="data-card-header">
                    <h3 className="data-card-title">{event.title || event.name}</h3>
                    <span className={`badge ${categoryColor}`}>
                      {event.category || 'Event'}
                    </span>
                  </div>
                  <div className="data-card-meta">
                    <span className="data-card-meta-item">
                      <Calendar size={12} />
                      {formatEventDate(event.date)}
                    </span>
                    {event.time && (
                      <span className="data-card-meta-item">
                        <Clock size={12} />
                        {event.time}
                      </span>
                    )}
                  </div>
                  {event.venue && (
                    <div className="data-card-meta">
                      <span className="data-card-meta-item">
                        <MapPin size={12} />
                        {event.venue}
                      </span>
                    </div>
                  )}
                  <div className="data-card-meta">
                    {event.club && (
                      <span className="data-card-meta-item">
                        <Tag size={12} />
                        {event.club}
                      </span>
                    )}
                    {(event.participants || event.max_participants) && (
                      <span className="data-card-meta-item">
                        <Users size={12} />
                        {event.participants || event.max_participants} participants
                      </span>
                    )}
                    <span className={`badge ${isFree ? 'emerald' : 'amber'}`}>
                      <Ticket size={10} />
                      {isFree ? 'Free' : `₹${event.fee || event.price}`}
                    </span>
                  </div>
                </div>
              );
            })
          : (
            <div className="empty-state">
              <Calendar size={48} />
              <h3>No events found</h3>
              <p>Try selecting a different category</p>
            </div>
          )}
      </div>
    </div>
  );
}
