'use client';

import { useState, useEffect } from 'react';
import { ChefHat, Flame, Wheat, Droplets, Beef } from 'lucide-react';
import { API } from '@/lib/api';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Snacks', 'Dinner'];

const MEAL_TIMELINE = [
  { name: 'Breakfast', time: '7:30 – 9:30 AM', icon: '' },
  { name: 'Lunch', time: '12:00 – 2:00 PM', icon: '' },
  { name: 'Snacks', time: '4:00 – 5:30 PM', icon: '' },
  { name: 'Dinner', time: '7:00 – 9:30 PM', icon: '' },
];

function SkeletonMenuCard() {
  return (
    <div className="data-card">
      <div className="skeleton" style={{ width: '70%', height: 16 }} />
      <div className="skeleton" style={{ width: '100%', height: 14 }} />
      <div className="skeleton" style={{ width: '30%', height: 12 }} />
      <div className="skeleton" style={{ width: '100%', height: 60 }} />
    </div>
  );
}

function getDietBadgeColor(diet) {
  const d = (diet || '').toLowerCase();
  if (d.includes('non-veg') || d.includes('nonveg') || d.includes('non_veg')) return 'rose';
  if (d.includes('vegan')) return 'cyan';
  if (d.includes('veg')) return 'emerald';
  return 'emerald';
}

export default function CafeteriaPage() {
  const [menu, setMenu] = useState([]);
  const [activeTab, setActiveTab] = useState('Breakfast');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchMenu() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${API.cafeteria}/tools/get_todays_menu`);
        if (!res.ok) throw new Error('Failed to fetch menu');
        const data = await res.json();

        // Backend returns { menu: { breakfast: [...], lunch: [...], ... } }
        // Flatten into a single array with meal_type annotated
        const items = [];
        const menuObj = data?.menu || {};
        Object.entries(menuObj).forEach(([mealType, mealItems]) => {
          if (Array.isArray(mealItems)) {
            mealItems.forEach((item) => {
              items.push({ ...item, meal_type: mealType });
            });
          }
        });
        setMenu(items);
      } catch (err) {
        setError('Failed to load the cafeteria menu. Please check if the Cafeteria server is running.');
      } finally {
        setLoading(false);
      }
    }
    fetchMenu();
  }, []);

  const filteredMenu = menu.filter((item) => {
    return (item.meal_type || '').toLowerCase() === activeTab.toLowerCase();
  });

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title"> Campus Cafeteria</h1>
        <p className="page-description">
          Check out today&apos;s menu, nutritional info, and meal timings across all campus eateries.
        </p>
      </div>

      {/* Meal Timeline */}
      <div className="meal-timeline">
        {MEAL_TIMELINE.map((meal) => (
          <button
            key={meal.name}
            className="meal-time-block"
            onClick={() => setActiveTab(meal.name)}
          >
            <div className="meal-icon">{meal.icon}</div>
            <div className="meal-name">{meal.name}</div>
            <div className="meal-time">{meal.time}</div>
          </button>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {MEAL_TYPES.map((type) => (
          <button
            key={type}
            className={`tab ${activeTab === type ? 'active' : ''}`}
            onClick={() => setActiveTab(type)}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && (
        <div className="glass-card" role="alert">
          <p className="data-card-subtitle">{error}</p>
        </div>
      )}

      {/* Menu Grid */}
      <div className="grid-3 stagger-children">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonMenuCard key={i} />)
          : filteredMenu.length > 0
          ? filteredMenu.map((item, idx) => (
              <div className="data-card" key={item.id || idx}>
                <div className="data-card-header">
                  <h3 className="data-card-title">{item.name}</h3>
                  <span className={`badge ${item.is_vegan ? 'cyan' : item.is_vegetarian ? 'emerald' : 'rose'}`}>
                    {item.is_vegan ? 'Vegan' : item.is_vegetarian ? 'Veg' : 'Non-Veg'}
                  </span>
                </div>
                {item.description && (
                  <p className="data-card-description">{item.description}</p>
                )}
                <div className="data-card-meta">
                  <span className="data-card-meta-item">
                    ₹{item.price || '—'}
                  </span>
                </div>
                <div className="nutrition-grid">
                  <div className="nutrition-item">
                    <div className="value">{item.calories || item.nutrition?.calories || '—'}</div>
                    <div className="label">Calories</div>
                  </div>
                  <div className="nutrition-item">
                    <div className="value">{item.protein || item.nutrition?.protein || '—'}g</div>
                    <div className="label">Protein</div>
                  </div>
                  <div className="nutrition-item">
                    <div className="value">{item.carbs || item.nutrition?.carbs || '—'}g</div>
                    <div className="label">Carbs</div>
                  </div>
                  <div className="nutrition-item">
                    <div className="value">{item.fat || item.nutrition?.fat || '—'}g</div>
                    <div className="label">Fat</div>
                  </div>
                </div>
              </div>
            ))
          : (
            <div className="empty-state">
              <ChefHat size={48} />
              <h3>No items for {activeTab}</h3>
              <p>Try selecting a different meal time</p>
            </div>
          )}
      </div>
    </div>
  );
}
