'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, BookOpen, Star, Filter } from 'lucide-react';
import { API } from '@/lib/api';

const GENRES = ['All', 'Fiction', 'Science', 'Technology', 'History', 'Philosophy', 'Mathematics'];

function SkeletonBookCard() {
  return (
    <div className="data-card">
      <div className="skeleton" style={{ width: '75%', height: 16 }} />
      <div className="skeleton" style={{ width: '50%', height: 14 }} />
      <div className="skeleton" style={{ width: '40%', height: 12 }} />
      <div className="skeleton" style={{ width: '100%', height: 36 }} />
    </div>
  );
}

function renderStars(rating) {
  const stars = [];
  const fullStars = Math.floor(rating || 0);
  for (let i = 0; i < 5; i++) {
    stars.push(
      <Star
        key={i}
        size={12}
        className={i < fullStars ? '' : ''}
        fill={i < fullStars ? 'currentColor' : 'none'}
        strokeWidth={i < fullStars ? 0 : 1.5}
        opacity={i < fullStars ? 1 : 0.3}
      />
    );
  }
  return stars;
}

export default function LibraryPage() {
  const [books, setBooks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch popular books on initial load
  useEffect(() => {
    async function fetchPopular() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API.library}/tools/get_popular_books?limit=12`);
        if (!res.ok) throw new Error('Failed to fetch popular books');
        const data = await res.json();
        setBooks(data?.results || (Array.isArray(data) ? data : []));
      } catch (err) {
        setError('Failed to load library data. Please check if the Library server is running.');
      } finally {
        setLoading(false);
      }
    }
    fetchPopular();
  }, []);

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) return;

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError(null);
        setActiveGenre('All');
        const res = await fetch(
          `${API.library}/tools/search_books?query=${encodeURIComponent(searchQuery)}`
        );
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        setBooks(data?.results || (Array.isArray(data) ? data : []));
      } catch (err) {
        setError('Search failed. Please try again.');
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleGenreClick = useCallback(async (genre) => {
    setActiveGenre(genre);
    setSearchQuery('');
    try {
      setLoading(true);
      setError(null);

      let url;
      if (genre === 'All') {
        url = `${API.library}/tools/get_popular_books?limit=12`;
      } else {
        url = `${API.library}/tools/get_books_by_genre?genre=${encodeURIComponent(genre)}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch books');
      const data = await res.json();
      setBooks(data?.results || (Array.isArray(data) ? data : []));
    } catch (err) {
      setError('Failed to load books for this genre.');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title"> Library Explorer</h1>
        <p className="page-description">
          Search and browse through the campus library collection. Find books by title, author, or genre.
        </p>
      </div>

      {/* Search Bar */}
      <div className="search-input-lg">
        <Search size={20} />
        <input
          type="text"
          placeholder="Search books by title or author..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search books"
        />
      </div>

      {/* Genre Filter */}
      <div className="filter-bar">
        <Filter size={14} />
        {GENRES.map((genre) => (
          <button
            key={genre}
            className={`filter-chip ${activeGenre === genre ? 'active' : ''}`}
            onClick={() => handleGenreClick(genre)}
          >
            {genre}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card" role="alert">
          <p className="data-card-subtitle">{error}</p>
        </div>
      )}

      {/* Book Grid */}
      <div className="grid-3 stagger-children">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonBookCard key={i} />)
          : books.length > 0
          ? books.map((book, idx) => {
              const isAvailable =
                book.available_copies > 0 || book.available === true;
              return (
                <div className="data-card" key={book.id || idx}>
                  <div className="data-card-header">
                    <h3 className="data-card-title">{book.title}</h3>
                    <span className="badge purple">{book.genre || 'General'}</span>
                  </div>
                  <p className="data-card-subtitle">{book.author}</p>
                  <div className="data-card-meta">
                    <span className="data-card-meta-item">
                      <span
                        className={`availability-dot ${
                          isAvailable ? 'available' : 'unavailable'
                        }`}
                      />
                      {isAvailable ? 'Available' : 'Checked Out'}
                    </span>
                    {book.available_copies !== undefined && book.total_copies !== undefined && (
                      <span className="data-card-meta-item">
                        {book.available_copies}/{book.total_copies} copies
                      </span>
                    )}
                  </div>
                  {book.rating && (
                    <div className="data-card-meta">
                      <span className="data-card-meta-item">
                        {renderStars(book.rating)}
                        <span>{book.rating}</span>
                      </span>
                    </div>
                  )}
                </div>
              );
            })
          : (
            <div className="empty-state">
              <BookOpen size={48} />
              <h3>No books found</h3>
              <p>Try a different search term or genre</p>
            </div>
          )}
      </div>
    </div>
  );
}
