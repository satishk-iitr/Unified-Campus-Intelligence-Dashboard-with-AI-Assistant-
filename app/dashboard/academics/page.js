'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  GraduationCap,
  Search,
  BookOpen,
  Users,
  Clock,
  Mail,
  MapPin,
  Calendar,
  Award,
} from 'lucide-react';
import { API } from '@/lib/api';

const TABS = ['Courses', 'Faculty', 'Exam Schedule', 'Calendar'];

const DEPT_COLORS = {
  'Computer Science': 'purple',
  'computer science': 'purple',
  CS: 'purple',
  Mathematics: 'cyan',
  mathematics: 'cyan',
  Math: 'cyan',
  Physics: 'amber',
  physics: 'amber',
};

function getDeptColor(dept) {
  if (!dept) return 'emerald';
  for (const [key, color] of Object.entries(DEPT_COLORS)) {
    if (dept.toLowerCase().includes(key.toLowerCase())) return color;
  }
  return 'emerald';
}

function SkeletonCard() {
  return (
    <div className="data-card">
      <div className="skeleton" style={{ width: '75%', height: 16 }} />
      <div className="skeleton" style={{ width: '50%', height: 14 }} />
      <div className="skeleton" style={{ width: '100%', height: 12 }} />
      <div className="skeleton" style={{ width: '60%', height: 12 }} />
    </div>
  );
}

function SkeletonTable() {
  return (
    <div className="glass-card">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="skeleton" style={{ width: '100%', height: 20, marginBottom: 12 }} />
      ))}
    </div>
  );
}

function formatDate(dateStr) {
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

export default function AcademicsPage() {
  const [activeTab, setActiveTab] = useState('Courses');
  const [courses, setCourses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [exams, setExams] = useState([]);
  const [calendar, setCalendar] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchCourses = useCallback(async (query) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(
        `${API.academics}/tools/search_courses?query=${encodeURIComponent(query || '')}`
      );
      if (!res.ok) throw new Error('Failed to fetch courses');
      const data = await res.json();
      setCourses(data?.results || (Array.isArray(data) ? data : []));
    } catch (err) {
      setError('Failed to load courses. Please check if the Academics server is running.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchFaculty = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API.academics}/tools/get_faculty_info?name=`);
      if (!res.ok) throw new Error('Failed to fetch faculty');
      const data = await res.json();
      const fList = data?.faculty ? (Array.isArray(data.faculty) ? data.faculty : [data.faculty]) : (Array.isArray(data) ? data : []);
      setFaculty(fList);
    } catch (err) {
      setError('Failed to load faculty information.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchExams = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API.academics}/tools/get_exam_schedule`);
      if (!res.ok) throw new Error('Failed to fetch exam schedule');
      const data = await res.json();
      setExams(Array.isArray(data) ? data : data?.exams || data?.schedule || []);
    } catch (err) {
      setError('Failed to load exam schedule.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCalendar = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API.academics}/tools/get_academic_calendar`);
      if (!res.ok) throw new Error('Failed to fetch calendar');
      const data = await res.json();
      setCalendar(Array.isArray(data) ? data : data?.calendar || data?.events || []);
    } catch (err) {
      setError('Failed to load academic calendar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    switch (activeTab) {
      case 'Courses':
        fetchCourses('');
        break;
      case 'Faculty':
        fetchFaculty();
        break;
      case 'Exam Schedule':
        fetchExams();
        break;
      case 'Calendar':
        fetchCalendar();
        break;
    }
  }, [activeTab, fetchCourses, fetchFaculty, fetchExams, fetchCalendar]);

  // Debounced course search
  useEffect(() => {
    if (activeTab !== 'Courses' || !searchQuery.trim()) return;

    const timer = setTimeout(() => {
      fetchCourses(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, activeTab, fetchCourses]);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title"> Academics</h1>
        <p className="page-description">
          Browse courses, faculty directory, exam schedules, and the academic calendar.
        </p>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {TABS.map((tab) => (
          <button
            key={tab}
            className={`tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => {
              setActiveTab(tab);
              setSearchQuery('');
              setError(null);
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Course search */}
      {activeTab === 'Courses' && (
        <div className="search-input-lg">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search courses by name, code, or instructor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search courses"
          />
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="glass-card" role="alert">
          <p className="data-card-subtitle">{error}</p>
        </div>
      )}

      {/* ===== COURSES TAB ===== */}
      {activeTab === 'Courses' && (
        <div className="grid-3 stagger-children">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : courses.length > 0
            ? courses.map((course, idx) => (
                <div className="data-card" key={course.id || idx}>
                  <div className="data-card-header">
                    <div>
                      <span className={`badge ${getDeptColor(course.department)}`}>
                        {course.code || course.course_code}
                      </span>
                      <h3 className="data-card-title">{course.name || course.title}</h3>
                    </div>
                  </div>
                  <p className="data-card-subtitle">
                    {course.instructor || course.professor}
                  </p>
                  <div className="data-card-meta">
                    {course.department && (
                      <span className={`badge ${getDeptColor(course.department)}`}>
                        {course.department}
                      </span>
                    )}
                    {course.credits && (
                      <span className="data-card-meta-item">
                        <Award size={12} />
                        {course.credits} credits
                      </span>
                    )}
                  </div>
                  <div className="data-card-meta">
                    {course.schedule && (
                      <span className="data-card-meta-item">
                        <Clock size={12} />
                        {typeof course.schedule === 'object'
                          ? `${course.schedule.day} ${course.schedule.time} — ${course.schedule.room}`
                          : course.schedule}
                      </span>
                    )}
                    {course.current_enrollment !== undefined && (
                      <span className="data-card-meta-item">
                        <Users size={12} />
                        {course.current_enrollment}/{course.max_enrollment} enrolled
                      </span>
                    )}
                  </div>
                </div>
              ))
            : (
              <div className="empty-state">
                <GraduationCap size={48} />
                <h3>No courses found</h3>
                <p>Try a different search term</p>
              </div>
            )}
        </div>
      )}

      {/* ===== FACULTY TAB ===== */}
      {activeTab === 'Faculty' && (
        <div className="grid-3 stagger-children">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            : faculty.length > 0
            ? faculty.map((member, idx) => (
                <div className="data-card" key={member.id || idx}>
                  <h3 className="data-card-title">{member.name}</h3>
                  <div className="data-card-meta">
                    {member.department && (
                      <span className={`badge ${getDeptColor(member.department)}`}>
                        {member.department}
                      </span>
                    )}
                    {member.designation && (
                      <span className="badge purple">{member.designation}</span>
                    )}
                  </div>
                  <div className="data-card-meta">
                    {member.email && (
                      <span className="data-card-meta-item">
                        <Mail size={12} />
                        {member.email}
                      </span>
                    )}
                  </div>
                  <div className="data-card-meta">
                    {member.office_hours && (
                      <span className="data-card-meta-item">
                        <Clock size={12} />
                        {member.office_hours}
                      </span>
                    )}
                    {member.office && (
                      <span className="data-card-meta-item">
                        <MapPin size={12} />
                        {member.office}
                      </span>
                    )}
                  </div>
                  {member.specialization && (
                    <p className="data-card-description">
                      Specialization: {member.specialization}
                    </p>
                  )}
                </div>
              ))
            : (
              <div className="empty-state">
                <Users size={48} />
                <h3>No faculty data</h3>
                <p>Faculty information will appear here</p>
              </div>
            )}
        </div>
      )}

      {/* ===== EXAM SCHEDULE TAB ===== */}
      {activeTab === 'Exam Schedule' && (
        <div className="glass-card">
          {loading ? (
            <SkeletonTable />
          ) : exams.length > 0 ? (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Duration</th>
                  <th>Venue</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {exams.map((exam, idx) => (
                  <tr key={exam.id || idx}>
                    <td>{exam.course || exam.course_name || exam.subject}</td>
                    <td>{formatDate(exam.date)}</td>
                    <td>{exam.time || '—'}</td>
                    <td>{exam.duration || '—'}</td>
                    <td>{exam.venue || exam.room || '—'}</td>
                    <td>
                      <span className="badge purple">
                        {exam.type || exam.exam_type || 'Exam'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty-state">
              <BookOpen size={48} />
              <h3>No exam schedule available</h3>
              <p>Exam dates will be posted here</p>
            </div>
          )}
        </div>
      )}

      {/* ===== CALENDAR TAB ===== */}
      {activeTab === 'Calendar' && (
        <div className="stagger-children">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
            : calendar.length > 0
            ? calendar.map((event, idx) => (
                <div className="data-card" key={event.id || idx}>
                  <div className="data-card-header">
                    <h3 className="data-card-title">
                      {event.title || event.name || event.event}
                    </h3>
                    {event.type && (
                      <span className="badge cyan">{event.type}</span>
                    )}
                  </div>
                  <div className="data-card-meta">
                    <span className="data-card-meta-item">
                      <Calendar size={12} />
                      {formatDate(event.date || event.start_date)}
                      {event.end_date && ` – ${formatDate(event.end_date)}`}
                    </span>
                  </div>
                  {event.description && (
                    <p className="data-card-description">{event.description}</p>
                  )}
                </div>
              ))
            : (
              <div className="empty-state">
                <Calendar size={48} />
                <h3>No calendar events</h3>
                <p>Academic calendar will appear here</p>
              </div>
            )}
        </div>
      )}
    </div>
  );
}
