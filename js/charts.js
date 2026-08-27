/**
 * Chart Manager for FitTrack Pro
 * Handles rendering and dynamic updates of Chart.js visual graphs.
 */

class FitCharts {
  constructor() {
    this.weeklyComboChart = null;
    this.workoutDonutChart = null;
    this.activeMinutesChart = null;
  }

  // Common dark theme configuration for Chart.js
  getCommonOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#9ca3af',
            font: { family: 'Inter', size: 12 }
          }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          titleColor: '#f9fafb',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 8
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#9ca3af', font: { family: 'Inter' } }
        },
        y: {
          grid: { color: 'rgba(255, 255, 255, 0.05)' },
          ticks: { color: '#9ca3af', font: { family: 'Inter' } }
        }
      }
    };
  }

  initOrUpdateCharts() {
    const summary = window.fitStorage.getPastNDaysSummary(7);
    const activities = window.fitStorage.getActivities();

    this.renderWeeklyComboChart(summary);
    this.renderWorkoutDonutChart(activities);
    this.renderActiveMinutesChart(summary);
  }

  // 1. Weekly Steps & Calories Combo Chart (Bar + Line)
  renderWeeklyComboChart(summaryData) {
    const ctx = document.getElementById('weeklyComboChart');
    if (!ctx) return;

    const labels = summaryData.map(d => d.dayLabel);
    const stepsData = summaryData.map(d => d.steps);
    const caloriesData = summaryData.map(d => d.totalCalories);

    if (this.weeklyComboChart) {
      this.weeklyComboChart.data.labels = labels;
      this.weeklyComboChart.data.datasets[0].data = stepsData;
      this.weeklyComboChart.data.datasets[1].data = caloriesData;
      this.weeklyComboChart.update();
      return;
    }

    this.weeklyComboChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Daily Steps',
            data: stepsData,
            backgroundColor: 'rgba(0, 242, 254, 0.55)',
            borderColor: '#00f2fe',
            borderWidth: 1.5,
            borderRadius: 6,
            yAxisID: 'y'
          },
          {
            label: 'Total Calories (kcal)',
            data: caloriesData,
            type: 'line',
            borderColor: '#f97316',
            backgroundColor: 'rgba(249, 115, 22, 0.15)',
            borderWidth: 3,
            tension: 0.4,
            fill: true,
            pointBackgroundColor: '#f97316',
            pointRadius: 4,
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        ...this.getCommonOptions(),
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#9ca3af' }
          },
          y: {
            type: 'linear',
            display: true,
            position: 'left',
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#00f2fe' },
            title: { display: true, text: 'Steps', color: '#00f2fe', font: { size: 11 } }
          },
          y1: {
            type: 'linear',
            display: true,
            position: 'right',
            grid: { drawOnChartArea: false },
            ticks: { color: '#f97316' },
            title: { display: true, text: 'Calories (kcal)', color: '#f97316', font: { size: 11 } }
          }
        }
      }
    });
  }

  // 2. Workout Distribution Donut Chart
  renderWorkoutDonutChart(activities) {
    const ctx = document.getElementById('workoutDonutChart');
    if (!ctx) return;

    // Aggregate workout count by type
    const typeCounts = {};
    activities.forEach(a => {
      typeCounts[a.type] = (typeCounts[a.type] || 0) + 1;
    });

    const labels = Object.keys(typeCounts);
    const dataValues = Object.values(typeCounts);

    const colorMap = {
      Running: '#3b82f6',
      Weightlifting: '#a855f7',
      Cycling: '#10b981',
      Swimming: '#00f2fe',
      Yoga: '#f59e0b',
      Walking: '#ec4899',
      HIIT: '#ef4444',
      Boxing: '#8b5cf6',
      Pilates: '#06b6d4'
    };

    const backgroundColors = labels.map(label => colorMap[label] || '#64748b');

    if (this.workoutDonutChart) {
      this.workoutDonutChart.data.labels = labels;
      this.workoutDonutChart.data.datasets[0].data = dataValues;
      this.workoutDonutChart.data.datasets[0].backgroundColor = backgroundColors;
      this.workoutDonutChart.update();
      return;
    }

    this.workoutDonutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: dataValues,
          backgroundColor: backgroundColors,
          borderWidth: 2,
          borderColor: '#0f172a'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: '#9ca3af',
              padding: 12,
              font: { family: 'Inter', size: 11 }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                const label = context.label || '';
                const value = context.raw || 0;
                const total = context.chart.data.datasets[0].data.reduce((a, b) => a + b, 0);
                const percentage = Math.round((value / total) * 100);
                return ` ${label}: ${value} workouts (${percentage}%)`;
              }
            }
          }
        }
      }
    });
  }

  // 3. Weekly Active Minutes Trend Line
  renderActiveMinutesChart(summaryData) {
    const ctx = document.getElementById('activeMinutesChart');
    if (!ctx) return;

    const labels = summaryData.map(d => d.dayLabel);
    const minutesData = summaryData.map(d => d.workoutMinutes);
    const goalTarget = window.fitStorage.getGoals().activeMinutes || 60;
    const goalLine = summaryData.map(() => goalTarget);

    if (this.activeMinutesChart) {
      this.activeMinutesChart.data.labels = labels;
      this.activeMinutesChart.data.datasets[0].data = minutesData;
      this.activeMinutesChart.data.datasets[1].data = goalLine;
      this.activeMinutesChart.update();
      return;
    }

    this.activeMinutesChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Active Workout Minutes',
            data: minutesData,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.12)',
            borderWidth: 3,
            fill: true,
            tension: 0.3,
            pointBackgroundColor: '#10b981',
            pointRadius: 4
          },
          {
            label: 'Daily Target (min)',
            data: goalLine,
            borderColor: 'rgba(255, 255, 255, 0.3)',
            borderDash: [5, 5],
            borderWidth: 1.5,
            pointRadius: 0,
            fill: false
          }
        ]
      },
      options: this.getCommonOptions()
    });
  }
}

window.fitCharts = new FitCharts();
