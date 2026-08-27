/**
 * Storage Manager for FitTrack Pro
 * Handles LocalStorage persistence, seed data initialization, and CRUD operations.
 */

const STORAGE_KEYS = {
  ACTIVITIES: 'fittrack_activities_v1',
  GOALS: 'fittrack_goals_v1',
  DAILY_METRICS: 'fittrack_daily_metrics_v1'
};

const DEFAULT_GOALS = {
  steps: 10000,
  calories: 650,
  activeMinutes: 60,
  waterMl: 3000
};

// Helper: Format date as YYYY-MM-DD
function formatDateKey(dateObj) {
  const d = new Date(dateObj);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// MET values for standard exercise calorie calculations
const MET_VALUES = {
  Running: 9.8,
  Weightlifting: 5.0,
  Cycling: 7.5,
  Swimming: 8.0,
  Yoga: 3.3,
  Walking: 3.8,
  HIIT: 11.0,
  Boxing: 9.0,
  Pilates: 4.0
};

class FitStorage {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem(STORAGE_KEYS.ACTIVITIES)) {
      this.seedInitialData();
    }
  }

  seedInitialData() {
    const today = new Date();
    const seededActivities = [];
    const seededDailyMetrics = {};

    const activityTemplates = [
      { type: 'Running', title: '5K Morning Trail Run', duration: 32, calories: 340, distance: 5.2, intensity: 'High', notes: 'Great pace, felt energized!' },
      { type: 'Weightlifting', title: 'Upper Body Hypertrophy', duration: 55, calories: 310, distance: 0, intensity: 'High', notes: 'Bench press PR 95kg x 5' },
      { type: 'Cycling', title: 'Coastal Speed Ride', duration: 45, calories: 420, distance: 14.5, intensity: 'Moderate', notes: 'Windy conditions on return leg' },
      { type: 'Yoga', title: 'Vinyasa Flow & Stretch', duration: 40, calories: 150, distance: 0, intensity: 'Low', notes: 'Focused on hip mobility' },
      { type: 'HIIT', title: 'Tabata Full Body Burn', duration: 25, calories: 320, distance: 0, intensity: 'Extreme', notes: 'Heart rate peaked at 178 bpm' },
      { type: 'Walking', title: 'Evening Neighborhood Walk', duration: 35, calories: 145, distance: 3.1, intensity: 'Low', notes: 'Relaxing post-dinner walk' },
      { type: 'Swimming', title: 'Freestyle Lap Interval', duration: 40, calories: 380, distance: 1.8, intensity: 'High', notes: '30 laps unbroken' }
    ];

    // Seed past 7 days of rich data
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = formatDateKey(d);

      // Random step count & water intake for sample data
      const steps = Math.floor(7500 + Math.random() * 4500);
      const waterMl = Math.floor(2000 + Math.random() * 1250 / 250) * 250;
      
      seededDailyMetrics[dateKey] = { steps, waterMl };

      // Add 1 or 2 workouts per day
      const templateIndex = (i * 2) % activityTemplates.length;
      const act1 = {
        ...activityTemplates[templateIndex],
        id: 'act_' + Date.now() + '_' + i + '_1',
        date: dateKey,
        timestamp: new Date(d.setHours(8, 30)).getTime()
      };
      seededActivities.push(act1);

      if (i % 2 === 0) {
        const templateIndex2 = (i + 3) % activityTemplates.length;
        const act2 = {
          ...activityTemplates[templateIndex2],
          id: 'act_' + Date.now() + '_' + i + '_2',
          date: dateKey,
          timestamp: new Date(d.setHours(17, 45)).getTime()
        };
        seededActivities.push(act2);
      }
    }

    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(seededActivities));
    localStorage.setItem(STORAGE_KEYS.DAILY_METRICS, JSON.stringify(seededDailyMetrics));
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(DEFAULT_GOALS));
  }

  // Activity CRUD
  getActivities() {
    const data = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    return data ? JSON.parse(data) : [];
  }

  addActivity(activity) {
    const activities = this.getActivities();
    const newActivity = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
      timestamp: Date.now(),
      ...activity
    };
    activities.unshift(newActivity);
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
    return newActivity;
  }

  deleteActivity(id) {
    let activities = this.getActivities();
    activities = activities.filter(a => a.id !== id);
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
  }

  // Goals
  getGoals() {
    const data = localStorage.getItem(STORAGE_KEYS.GOALS);
    return data ? JSON.parse(data) : DEFAULT_GOALS;
  }

  saveGoals(goals) {
    localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(goals));
  }

  // Daily Metrics (Steps & Water)
  getDailyMetrics(dateKey = formatDateKey(new Date())) {
    const data = localStorage.getItem(STORAGE_KEYS.DAILY_METRICS);
    const allMetrics = data ? JSON.parse(data) : {};
    return allMetrics[dateKey] || { steps: 0, waterMl: 0 };
  }

  updateDailyMetrics(dateKey, patch) {
    const data = localStorage.getItem(STORAGE_KEYS.DAILY_METRICS);
    const allMetrics = data ? JSON.parse(data) : {};
    const current = allMetrics[dateKey] || { steps: 0, waterMl: 0 };
    allMetrics[dateKey] = { ...current, ...patch };
    localStorage.setItem(STORAGE_KEYS.DAILY_METRICS, JSON.stringify(allMetrics));
    return allMetrics[dateKey];
  }

  addWater(amountMl = 250, dateKey = formatDateKey(new Date())) {
    const current = this.getDailyMetrics(dateKey);
    const newWater = (current.waterMl || 0) + amountMl;
    return this.updateDailyMetrics(dateKey, { waterMl: newWater });
  }

  addSteps(amountSteps = 1000, dateKey = formatDateKey(new Date())) {
    const current = this.getDailyMetrics(dateKey);
    const newSteps = (current.steps || 0) + amountSteps;
    return this.updateDailyMetrics(dateKey, { steps: newSteps });
  }

  // Utility to get past N days metrics summary
  getPastNDaysSummary(daysCount = 7) {
    const summary = [];
    const today = new Date();
    const activities = this.getActivities();
    const dailyMetrics = JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_METRICS) || '{}');

    for (let i = daysCount - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateKey = formatDateKey(d);

      const dayActs = activities.filter(a => a.date === dateKey);
      const workoutCalories = dayActs.reduce((sum, a) => sum + Number(a.calories || 0), 0);
      const workoutMinutes = dayActs.reduce((sum, a) => sum + Number(a.duration || 0), 0);

      const metrics = dailyMetrics[dateKey] || { steps: 0, waterMl: 0 };

      // Estimate calories burned from steps (~0.04 kcal per step)
      const stepCalories = Math.round(metrics.steps * 0.04);
      const totalCalories = workoutCalories + stepCalories;

      const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' });

      summary.push({
        dateKey,
        dayLabel,
        steps: metrics.steps || 0,
        waterMl: metrics.waterMl || 0,
        workoutCalories,
        stepCalories,
        totalCalories,
        workoutMinutes,
        workoutCount: dayActs.length
      });
    }
    return summary;
  }

  // Estimate calories using MET formula: Calories = MET * weight_in_kg * (duration_min / 60)
  // Assuming default weight = 70kg
  estimateCalories(type, durationMinutes, userWeightKg = 70) {
    const met = MET_VALUES[type] || 6.0;
    return Math.round(met * userWeightKg * (durationMinutes / 60));
  }

  // Export / Import
  exportData() {
    const exportObject = {
      activities: this.getActivities(),
      goals: this.getGoals(),
      dailyMetrics: JSON.parse(localStorage.getItem(STORAGE_KEYS.DAILY_METRICS) || '{}'),
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(exportObject, null, 2);
  }

  importData(jsonString) {
    try {
      const parsed = JSON.parse(jsonString);
      if (parsed.activities && parsed.goals && parsed.dailyMetrics) {
        localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(parsed.activities));
        localStorage.setItem(STORAGE_KEYS.GOALS, JSON.stringify(parsed.goals));
        localStorage.setItem(STORAGE_KEYS.DAILY_METRICS, JSON.stringify(parsed.dailyMetrics));
        return true;
      }
    } catch (e) {
      console.error('Import failed', e);
    }
    return false;
  }

  resetAll() {
    localStorage.removeItem(STORAGE_KEYS.ACTIVITIES);
    localStorage.removeItem(STORAGE_KEYS.GOALS);
    localStorage.removeItem(STORAGE_KEYS.DAILY_METRICS);
    this.seedInitialData();
  }
}

window.fitStorage = new FitStorage();
