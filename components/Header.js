'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Bell, Sun, Moon, X, BookOpen, Calendar, GraduationCap, ChefHat } from 'lucide-react';
import { useRouter } from 'next/navigation';

const NOTIFICATIONS = [
  { id: 1, title: 'New Event: TechFest 2026', desc: 'Registrations are now open', time: '2m ago', icon: 'event' },
  { id: 2, title: 'Library: Book Due Soon', desc: '"Clean Code" due in 2 days', time: '1h ago', icon: 'library' },
  { id: 3, title: 'Exam Schedule Updated', desc: 'CS301 midterm moved to July 5', time: '3h ago', icon: 'academic' },
];

export default function Header({ sidebarCollapsed }) {
  const [theme, setTheme] = useState('dark');
  const [greeting, setGreeting] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(3);
  const router = useRouter();
  const notifRef = useRef(null);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    const savedTheme = localStorage.getItem('campus-theme') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  // Close notifications when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('campus-theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (q.includes('book') || q.includes('library')) {
        router.push('/dashboard/library');
      } else if (q.includes('food') || q.includes('menu') || q.includes('cafeteria') || q.includes('lunch') || q.includes('dinner')) {
        router.push('/dashboard/cafeteria');
      } else if (q.includes('event') || q.includes('fest') || q.includes('hackathon') || q.includes('workshop')) {
        router.push('/dashboard/events');
      } else if (q.includes('course') || q.includes('exam') || q.includes('faculty') || q.includes('academic')) {
        router.push('/dashboard/academics');
      } else {
        router.push('/dashboard/library');
      }
      setSearchQuery('');
    }
  };

  const handleNotificationClick = () => {
    setShowNotifications((prev) => !prev);
    setUnreadCount(0);
  };

  return (
    <header className={`header ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="header-left">
        <h1 className="header-greeting">
          {greeting}, <span>Student</span>
        </h1>
      </div>

      <div className="header-right">
        <div className="search-bar">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search anything..."
            aria-label="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearch}
          />
          {searchQuery && (
            <button className="search-clear-btn" onClick={() => setSearchQuery('')}>
              <X size={14} />
            </button>
          )}
        </div>

        <button
          className="header-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="notification-wrapper" ref={notifRef}>
          <button
            className="header-btn"
            title="Notifications"
            aria-label="Notifications"
            onClick={handleNotificationClick}
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notification-dot"></span>}
          </button>

          {showNotifications && (
            <div className="notification-panel">
              <div className="notification-panel-header">
                <span>Notifications</span>
                <span className="badge badge-purple">{NOTIFICATIONS.length}</span>
              </div>
              {NOTIFICATIONS.map((n) => (
                <div key={n.id} className="notification-item">
                  <div className="notification-item-icon">
                    {n.icon === 'event' && <Calendar size={14} />}
                    {n.icon === 'library' && <BookOpen size={14} />}
                    {n.icon === 'academic' && <GraduationCap size={14} />}
                    {n.icon === 'cafeteria' && <ChefHat size={14} />}
                  </div>
                  <div className="notification-item-content">
                    <div className="notification-item-title">{n.title}</div>
                    <div className="notification-item-desc">{n.desc}</div>
                    <div className="notification-item-time">{n.time}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
