'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  BookOpen,
  ChefHat,
  Calendar,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
} from 'lucide-react';

const navItems = [
  {
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    section: 'main',
  },
  {
    label: 'Library',
    href: '/dashboard/library',
    icon: BookOpen,
    section: 'campus',
  },
  {
    label: 'Cafeteria',
    href: '/dashboard/cafeteria',
    icon: ChefHat,
    section: 'campus',
  },
  {
    label: 'Events',
    href: '/dashboard/events',
    icon: Calendar,
    section: 'campus',
  },
  {
    label: 'Academics',
    href: '/dashboard/academics',
    icon: GraduationCap,
    section: 'campus',
  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const pathname = usePathname();

  const isActive = (href) => {
    if (href === '/dashboard') return pathname === '/dashboard';
    return pathname.startsWith(href);
  };

  const mainItems = navItems.filter((i) => i.section === 'main');
  const campusItems = navItems.filter((i) => i.section === 'campus');

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <Zap />
        </div>
        {!collapsed && (
          <div>
            <div className="sidebar-title">CampusIQ</div>
            <div className="sidebar-subtitle">Intelligence Dashboard</div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {!collapsed && <div className="sidebar-section-label">Dashboard</div>}
        {mainItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="nav-item-icon" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}

        {!collapsed && (
          <div className="sidebar-section-label">Campus Services</div>
        )}
        {campusItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-item ${isActive(item.href) ? 'active' : ''}`}
            title={collapsed ? item.label : undefined}
          >
            <item.icon className="nav-item-icon" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className="sidebar-toggle"
          onClick={onToggle}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight size={18} />
          ) : (
            <ChevronLeft size={18} />
          )}
        </button>
      </div>
    </aside>
  );
}
