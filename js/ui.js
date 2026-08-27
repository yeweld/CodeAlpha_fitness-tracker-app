/**
 * UI Controller for FitTrack Pro Mobile PWA
 * Handles ring animation updates, workout cards, modals/bottom sheets, filters, and toasts.
 */

class FitUI {
  constructor() {
    this.currentFilter = 'all';
    this.searchQuery = '';
  }

  init() {
    this.renderAll();
    this.bindEvents();
  }

  renderAll() {
    this.renderHeaderDate();
    this.renderTopStats();
    this.renderProgressRings();
    this.renderRecentActivities();
    this.renderFullActivityHistory();
    this.renderGoalsForm();
    if (window.fitCharts) {
      window.fitCharts.initOrUpdateCharts();
    }
  }

  renderHeaderDate() {
    const el = document.getElementById('todayDateText');
    if (el) {
      const options = { weekday: 'short', month: 'short', day: 'numeric' };
      el.textContent = new Date().toLocaleDateString('en-US', options);
    }
  }

  // Render Daily Top Stat Cards
  renderTopStats() {
    const goals = window.fitStorage.getGoals();
    const dailyMetrics = window.fitStorage.getDailyMetrics();
    const activities = window.fitStorage.getActivities();
    const todayKey = new Date().toISOString().split('T')[0];

    const todayActivities = activities.filter(a => a.date === todayKey);
    const todayWorkoutCal = todayActivities.reduce((sum, a) => sum + Number(a.calories || 0), 0);
    const todayActiveMin = todayActivities.reduce((sum, a) => sum + Number(a.duration || 0), 0);

    const stepCal = Math.round((dailyMetrics.steps || 0) * 0.04);
    const totalTodayCal = todayWorkoutCal + stepCal;

    // Element bindings
    const stepsValEl = document.getElementById('statTodaySteps');
    const calValEl = document.getElementById('statTodayCalories');
    const minValEl = document.getElementById('statTodayActiveMin');
    const waterValEl = document.getElementById('statTodayWater');

    if (stepsValEl) stepsValEl.textContent = (dailyMetrics.steps || 0).toLocaleString();
    if (calValEl) calValEl.textContent = totalTodayCal.toLocaleString();
    if (minValEl) minValEl.textContent = todayActiveMin;
    if (waterValEl) waterValEl.textContent = `${((dailyMetrics.waterMl || 0) / 1000).toFixed(1)}L`;
  }

  // Render SVG Circular Progress Rings
  renderProgressRings() {
    const goals = window.fitStorage.getGoals();
    const dailyMetrics = window.fitStorage.getDailyMetrics();
    const activities = window.fitStorage.getActivities();
    const todayKey = new Date().toISOString().split('T')[0];

    const todayActivities = activities.filter(a => a.date === todayKey);
    const todayWorkoutCal = todayActivities.reduce((sum, a) => sum + Number(a.calories || 0), 0);
    const todayActiveMin = todayActivities.reduce((sum, a) => sum + Number(a.duration || 0), 0);

    const stepCal = Math.round((dailyMetrics.steps || 0) * 0.04);
    const totalTodayCal = todayWorkoutCal + stepCal;

    // Rings Data
    const rings = [
      { id: 'steps', current: dailyMetrics.steps || 0, target: goals.steps || 10000, label: 'Steps', sub: 'steps', color: '#00f2fe' },
      { id: 'calories', current: totalTodayCal, target: goals.calories || 650, label: 'Calories', sub: 'kcal', color: '#f97316' },
      { id: 'active', current: todayActiveMin, target: goals.activeMinutes || 60, label: 'Active', sub: 'mins', color: '#10b981' },
      { id: 'water', current: dailyMetrics.waterMl || 0, target: goals.waterMl || 3000, label: 'Water', sub: 'ml', color: '#a855f7' }
    ];

    const CIRCUMFERENCE = 251.2; // 2 * pi * r (r=40)

    rings.forEach(ring => {
      const percent = Math.min(100, Math.round((ring.current / ring.target) * 100));
      const strokeOffset = CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE;

      const circleEl = document.getElementById(`ringCircle_${ring.id}`);
      const percentEl = document.getElementById(`ringPercent_${ring.id}`);
      const descEl = document.getElementById(`ringDesc_${ring.id}`);

      if (circleEl) {
        circleEl.style.strokeDasharray = `${CIRCUMFERENCE}`;
        circleEl.style.strokeDashoffset = `${strokeOffset}`;
        circleEl.style.stroke = ring.color;
      }
      if (percentEl) percentEl.textContent = `${percent}%`;
      if (descEl) descEl.textContent = `${ring.current.toLocaleString()} / ${ring.target.toLocaleString()}`;
    });
  }

  // Render recent activities on Dashboard
  renderRecentActivities() {
    const listEl = document.getElementById('recentActivityList');
    if (!listEl) return;

    const activities = window.fitStorage.getActivities().slice(0, 4);

    if (activities.length === 0) {
      listEl.innerHTML = `<p style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 1rem;">No workouts logged yet. Tap + to log your first activity!</p>`;
      return;
    }

    listEl.innerHTML = activities.map(act => this.createActivityCardHTML(act)).join('');
  }

  // Render full activity history in History Tab with filter & search
  renderFullActivityHistory() {
    const listEl = document.getElementById('fullActivityHistoryList');
    if (!listEl) return;

    let activities = window.fitStorage.getActivities();

    // Filter by type
    if (this.currentFilter !== 'all') {
      activities = activities.filter(a => a.type.toLowerCase() === this.currentFilter.toLowerCase());
    }

    // Search query
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      activities = activities.filter(a => 
        a.title.toLowerCase().includes(q) || 
        a.type.toLowerCase().includes(q) || 
        (a.notes && a.notes.toLowerCase().includes(q))
      );
    }

    if (activities.length === 0) {
      listEl.innerHTML = `<p style="text-align: center; color: var(--text-muted); font-size: 0.85rem; padding: 2rem;">No matching activity logs found.</p>`;
      return;
    }

    listEl.innerHTML = activities.map(act => this.createActivityCardHTML(act, true)).join('');
  }

  createActivityCardHTML(act, showDelete = false) {
    const iconClassMap = {
      Running: { icon: '🏃', class: 'run' },
      Weightlifting: { icon: '🏋️', class: 'gym' },
      Cycling: { icon: '🚴', class: 'cycle' },
      Swimming: { icon: '🏊', class: 'swim' },
      Yoga: { icon: '🧘', class: 'yoga' },
      Walking: { icon: '🚶', class: 'walk' },
      HIIT: { icon: '⚡', class: 'hiit' },
      Boxing: { icon: '🥊', class: 'gym' },
      Pilates: { icon: '🤸', class: 'yoga' }
    };

    const typeConfig = iconClassMap[act.type] || { icon: '🔥', class: 'run' };
    const dateFormatted = new Date(act.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    return `
      <div class="act-card" id="actCard_${act.id}">
        <div class="act-left">
          <div class="act-icon ${typeConfig.class}">${typeConfig.icon}</div>
          <div class="act-details">
            <div class="act-title">${act.title}</div>
            <div class="act-meta">${dateFormatted} • ${act.type} ${act.distance ? `• ${act.distance}km` : ''}</div>
          </div>
        </div>
        <div class="act-right">
          <div class="act-cal">+${act.calories} kcal</div>
          <div class="act-duration">${act.duration} mins</div>
          ${showDelete ? `
            <button class="action-icon-btn" onclick="window.fitUI.deleteActivity('${act.id}')" title="Delete Activity" style="margin-top: 0.2rem;">
              🗑️
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  renderGoalsForm() {
    const goals = window.fitStorage.getGoals();
    const stepsInput = document.getElementById('goalInputSteps');
    const caloriesInput = document.getElementById('goalInputCalories');
    const minInput = document.getElementById('goalInputActiveMin');
    const waterInput = document.getElementById('goalInputWater');

    if (stepsInput) stepsInput.value = goals.steps;
    if (caloriesInput) caloriesInput.value = goals.calories;
    if (minInput) minInput.value = goals.activeMinutes;
    if (waterInput) waterInput.value = goals.waterMl;
  }

  deleteActivity(id) {
    if (confirm('Are you sure you want to delete this activity log?')) {
      window.fitStorage.deleteActivity(id);
      this.renderAll();
      this.showToast('Activity log deleted');
    }
  }

  bindEvents() {
    // Quick Add Water Button (+250ml)
    const quickWaterBtn = document.getElementById('quickAddWaterBtn');
    if (quickWaterBtn) {
      quickWaterBtn.addEventListener('click', () => {
        window.fitStorage.addWater(250);
        this.renderAll();
        this.showToast('💧 Added +250ml Water Intake!');
      });
    }

    // Quick Add Steps Button (+1000)
    const quickStepsBtn = document.getElementById('quickAddStepsBtn');
    if (quickStepsBtn) {
      quickStepsBtn.addEventListener('click', () => {
        window.fitStorage.addSteps(1000);
        this.renderAll();
        this.showToast('👟 Added +1,000 Steps!');
      });
    }

    // Search input event
    const searchInput = document.getElementById('historySearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.renderFullActivityHistory();
      });
    }

    // Filter pills
    const filterButtons = document.querySelectorAll('.filter-pill');
    filterButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentFilter = btn.dataset.filter;
        this.renderFullActivityHistory();
      });
    });
  }

  // Toast message dispenser
  showToast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span>${message}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      toast.style.transition = '0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }
}

window.fitUI = new FitUI();
