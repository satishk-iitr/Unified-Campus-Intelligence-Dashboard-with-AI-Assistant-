'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { API } from '@/lib/api';
import {
  BookOpen,
  ChefHat,
  Calendar,
  GraduationCap,
  MapPin,
  Clock,
  Users,
  Star,
  ArrowUpRight,
} from 'lucide-react';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function SkeletonStatCard() {
  return (
    <div className="stat-card">
      <div className="skeleton" style={{ width: 44, height: 44, borderRadius: 10 }} />
      <div className="skeleton" style={{ width: 60, height: 28, marginTop: 16 }} />
      <div className="skeleton" style={{ width: 100, height: 14, marginTop: 8 }} />
    </div>
  );
}

function SkeletonDataCard() {
  return (
    <div className="data-card">
      <div className="skeleton" style={{ width: '80%', height: 16 }} />
      <div className="skeleton" style={{ width: '60%', height: 14 }} />
      <div className="skeleton" style={{ width: '40%', height: 12 }} />
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState({
    books: null,
    menuItems: null,
    events: null,
    courses: null,
  });
  const [recentEvents, setRecentEvents] = useState([]);
  const [popularBooks, setPopularBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError(null);

        const [booksRes, menuRes, eventsRes, coursesRes] = await Promise.allSettled([
          fetch(`${API.library}/tools/get_popular_books?limit=100`),
          fetch(`${API.cafeteria}/tools/get_todays_menu`),
          fetch(`${API.events}/tools/get_upcoming_events?days=30`),
          fetch(`${API.academics}/tools/search_courses?query=`),
        ]);

        const booksData =
          booksRes.status === 'fulfilled' && booksRes.value.ok
            ? await booksRes.value.json()
            : null;
        const menuData =
          menuRes.status === 'fulfilled' && menuRes.value.ok
            ? await menuRes.value.json()
            : null;
        const eventsData =
          eventsRes.status === 'fulfilled' && eventsRes.value.ok
            ? await eventsRes.value.json()
            : null;
        const coursesData =
          coursesRes.status === 'fulfilled' && coursesRes.value.ok
            ? await coursesRes.value.json()
            : null;

        const booksList = booksData?.results || (Array.isArray(booksData) ? booksData : []);
        
        // Cafeteria returns { menu: { breakfast: [...], lunch: [...], ... } }
        let menuCount = 0;
        if (menuData?.menu) {
          Object.values(menuData.menu).forEach((items) => {
            if (Array.isArray(items)) menuCount += items.length;
          });
        } else if (menuData?.items) {
          menuCount = menuData.items.length;
        }
        
        const eventsList = eventsData?.events || (Array.isArray(eventsData) ? eventsData : []);
        const coursesList = coursesData?.results || coursesData?.courses || (Array.isArray(coursesData) ? coursesData : []);

        setStats({
          books: booksList.length,
          menuItems: menuCount,
          events: eventsList.length,
          courses: coursesList.length,
        });

        setRecentEvents(eventsList.slice(0, 4));
        setPopularBooks(booksList.slice(0, 4));
      } catch (err) {
        setError('Failed to load dashboard data. Please make sure backend servers are running.');
      } finally {
        setLoading(false);
      }
    }

    fetchDashboardData();
  }, []);

  const quickActions = [
    { label: ' Search Library', href: '/dashboard/library' },
    { label: ' Today\'s Menu', href: '/dashboard/cafeteria' },
    { label: ' Events', href: '/dashboard/events' },
    { label: ' Courses', href: '/dashboard/academics' },
  ];

  const statCards = [
    {
      icon: BookOpen,
      color: 'purple',
      value: stats.books,
      label: 'Books Available',
      emoji: '',
    },
    {
      icon: ChefHat,
      color: 'amber',
      value: stats.menuItems,
      label: "Today's Menu Items",
      emoji: '',
    },
    {
      icon: Calendar,
      color: 'cyan',
      value: stats.events,
      label: 'Upcoming Events',
      emoji: '',
    },
    {
      icon: GraduationCap,
      color: 'emerald',
      value: stats.courses,
      label: 'Active Courses',
      emoji: '',
    },
  ];

  const getCategoryBadgeColor = (category) => {
    const colors = {
      Technical: 'purple',
      Cultural: 'amber',
      Sports: 'emerald',
      Workshop: 'cyan',
      Hackathon: 'rose',
      Seminar: 'purple',
    };
    return colors[category] || 'purple';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">
          {getGreeting()}, Student 
        </h1>
        <p className="page-description">
          Here&apos;s what&apos;s happening across your campus today.
        </p>
      </div>

      {error && (
        <div className="glass-card" role="alert">
          <p className="data-card-subtitle">{error}</p>
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid stagger-children">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonStatCard key={i} />)
          : statCards.map((stat) => (
              <div className="stat-card" key={stat.label}>
                <div className={`stat-card-icon ${stat.color}`}>
                  <stat.icon size={22} />
                </div>
                <div className="stat-card-value">
                  {stat.value !== null ? stat.value : '—'}
                </div>
                <div className="stat-card-label">{stat.label}</div>
              </div>
            ))}
      </div>

      {/* Quick Actions */}
      <div className="section-header">
        <div>
          <h2 className="section-title">Quick Actions</h2>
        </div>
      </div>
      <div className="quick-actions">
        {quickActions.map((action) => (
          <Link key={action.href} href={action.href} className="quick-action">
            {action.label}
            <ArrowUpRight size={14} />
          </Link>
        ))}
      </div>

      {/* Recent Events */}
      <div className="section-header">
        <div>
          <h2 className="section-title">Upcoming Events</h2>
          <p className="section-subtitle">Don&apos;t miss out on what&apos;s happening</p>
        </div>
        <Link href="/dashboard/events" className="btn btn-ghost">
          View All <ArrowUpRight size={14} />
        </Link>
      </div>
      <div className="grid-2 stagger-children">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonDataCard key={i} />)
          : recentEvents.length > 0
          ? recentEvents.map((event, idx) => (
              <div className="data-card" key={event.id || idx}>
                <div className="data-card-header">
                  <h3 className="data-card-title">{event.title || event.name}</h3>
                  <span
                    className={`badge ${getCategoryBadgeColor(event.category)}`}
                  >
                    {event.category || 'Event'}
                  </span>
                </div>
                <div className="data-card-meta">
                  <span className="data-card-meta-item">
                    <Calendar size={12} />
                    {formatDate(event.date)}
                  </span>
                  {event.venue && (
                    <span className="data-card-meta-item">
                      <MapPin size={12} />
                      {event.venue}
                    </span>
                  )}
                  {event.time && (
                    <span className="data-card-meta-item">
                      <Clock size={12} />
                      {event.time}
                    </span>
                  )}
                </div>
              </div>
            ))
          : (
            <div className="empty-state">
              <Calendar size={48} />
              <h3>No upcoming events</h3>
              <p>Check back later for new events</p>
            </div>
          )}
      </div>

      {/* Popular Books */}
      <div className="section-header" style={{ marginTop: 28 }}>
        <div>
          <h2 className="section-title">Popular Books</h2>
          <p className="section-subtitle">Most borrowed titles this month</p>
        </div>
        <Link href="/dashboard/library" className="btn btn-ghost">
          View All <ArrowUpRight size={14} />
        </Link>
      </div>
      <div className="grid-2 stagger-children">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonDataCard key={i} />)
          : popularBooks.length > 0
          ? popularBooks.map((book, idx) => (
              <div className="data-card" key={book.id || idx}>
                <h3 className="data-card-title">{book.title}</h3>
                <p className="data-card-subtitle">{book.author}</p>
                <div className="data-card-meta">
                  <span className="badge purple">{book.genre || 'General'}</span>
                  <span className="data-card-meta-item">
                    <span
                      className={`availability-dot ${
                        book.available_copies > 0 || book.available
                          ? 'available'
                          : 'unavailable'
                      }`}
                    />
                    {book.available_copies > 0 || book.available
                      ? 'Available'
                      : 'Checked Out'}
                  </span>
                  {book.rating && (
                    <span className="data-card-meta-item">
                      <Star size={12} />
                      {book.rating}
                    </span>
                  )}
                </div>
              </div>
            ))
          : (
            <div className="empty-state">
              <BookOpen size={48} />
              <h3>No books loaded</h3>
              <p>Library data will appear here</p>
            </div>
          )}
      </div>
    </div>
  );
}
