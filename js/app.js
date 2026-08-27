/**
 * Main Application Logic & Event Handlers for FitTrack Pro Mobile PWA
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize UI & Charts
  window.fitUI.init();

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js')
      .then(reg => console.log('PWA ServiceWorker registered:', reg.scope))
      .catch(err => console.log('ServiceWorker registration failed:', err));
  }

  // 1. Navigation Tab Controller
  const navItems = document.querySelectorAll('.nav-item');
  const tabViews = document.querySelectorAll('.tab-view');

  function switchTab(targetTabId) {
    navItems.forEach(item => {
      if (item.dataset.tab === targetTabId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    tabViews.forEach(view => {
      if (view.id === targetTabId) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    // Refresh charts if switching to dashboard
    if (targetTabId === 'tabDashboard' && window.fitCharts) {
      window.fitCharts.initOrUpdateCharts();
    }
  }

  navItems.forEach(item => {
    item.addEventListener('click', () => switchTab(item.dataset.tab));
  });

  // 2. Bottom Sheet Modal Handlers
  const sheetLogModal = document.getElementById('sheetLogModal');
  const sheetStepsModal = document.getElementById('sheetStepsModal');
  
  const fabAddBtn = document.getElementById('fabAddBtn');
  const closeLogSheetBtn = document.getElementById('closeLogSheetBtn');
  const closeStepsSheetBtn = document.getElementById('closeStepsSheetBtn');

  function openSheet(modalEl) {
    if (modalEl) modalEl.classList.add('active');
  }

  function closeSheet(modalEl) {
    if (modalEl) modalEl.classList.remove('active');
  }

  if (fabAddBtn) fabAddBtn.addEventListener('click', () => openSheet(sheetLogModal));
  if (closeLogSheetBtn) closeLogSheetBtn.addEventListener('click', () => closeSheet(sheetLogModal));
  if (closeStepsSheetBtn) closeStepsSheetBtn.addEventListener('click', () => closeSheet(sheetStepsModal));

  // Open Log Steps sheet button
  const openStepsModalBtn = document.getElementById('openStepsModalBtn');
  if (openStepsModalBtn) {
    openStepsModalBtn.addEventListener('click', () => openSheet(sheetStepsModal));
  }

  // Close modals on overlay tap
  [sheetLogModal, sheetStepsModal].forEach(overlay => {
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeSheet(overlay);
      });
    }
  });

  // 3. Auto Calorie Estimation based on MET and Duration
  const workoutTypeSelect = document.getElementById('workoutTypeSelect');
  const workoutDurationInput = document.getElementById('workoutDurationInput');
  const workoutCaloriesInput = document.getElementById('workoutCaloriesInput');

  function updateEstimatedCalories() {
    const type = workoutTypeSelect ? workoutTypeSelect.value : 'Running';
    const mins = Number(workoutDurationInput ? workoutDurationInput.value : 30);
    if (mins > 0 && window.fitStorage) {
      const estimated = window.fitStorage.estimateCalories(type, mins);
      if (workoutCaloriesInput) workoutCaloriesInput.value = estimated;
    }
  }

  if (workoutTypeSelect) workoutTypeSelect.addEventListener('change', updateEstimatedCalories);
  if (workoutDurationInput) workoutDurationInput.addEventListener('input', updateEstimatedCalories);

  // Set default date picker to today
  const workoutDateInput = document.getElementById('workoutDateInput');
  if (workoutDateInput) {
    workoutDateInput.value = new Date().toISOString().split('T')[0];
  }

  // 4. Submit New Workout Log Form
  const logWorkoutForm = document.getElementById('logWorkoutForm');
  if (logWorkoutForm) {
    logWorkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();
      
      const type = workoutTypeSelect.value;
      const title = document.getElementById('workoutTitleInput').value || `${type} Session`;
      const duration = Number(workoutDurationInput.value);
      const calories = Number(workoutCaloriesInput.value);
      const distance = Number(document.getElementById('workoutDistanceInput').value || 0);
      const intensity = document.getElementById('workoutIntensitySelect').value;
      const date = workoutDateInput.value || new Date().toISOString().split('T')[0];
      const notes = document.getElementById('workoutNotesInput').value;

      window.fitStorage.addActivity({
        type,
        title,
        duration,
        calories,
        distance,
        intensity,
        date,
        notes
      });

      closeSheet(sheetLogModal);
      logWorkoutForm.reset();
      workoutDateInput.value = new Date().toISOString().split('T')[0];

      window.fitUI.renderAll();
      window.fitUI.showToast('💪 Workout logged successfully!');
    });
  }

  // 5. Submit Custom Steps Log Form
  const logStepsForm = document.getElementById('logStepsForm');
  if (logStepsForm) {
    logStepsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const stepsVal = Number(document.getElementById('manualStepsInput').value);
      if (stepsVal > 0) {
        const todayKey = new Date().toISOString().split('T')[0];
        window.fitStorage.updateDailyMetrics(todayKey, { steps: stepsVal });
        closeSheet(sheetStepsModal);
        window.fitUI.renderAll();
        window.fitUI.showToast(`👟 Updated daily step count to ${stepsVal.toLocaleString()}`);
      }
    });
  }

  // 6. Save Goals Form
  const saveGoalsForm = document.getElementById('saveGoalsForm');
  if (saveGoalsForm) {
    saveGoalsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const steps = Number(document.getElementById('goalInputSteps').value);
      const calories = Number(document.getElementById('goalInputCalories').value);
      const activeMinutes = Number(document.getElementById('goalInputActiveMin').value);
      const waterMl = Number(document.getElementById('goalInputWater').value);

      window.fitStorage.saveGoals({ steps, calories, activeMinutes, waterMl });
      window.fitUI.renderAll();
      window.fitUI.showToast('🎯 Daily target goals updated!');
    });
  }

  // 7. Data Management (Export, Import, Reset)
  const exportDataBtn = document.getElementById('exportDataBtn');
  if (exportDataBtn) {
    exportDataBtn.addEventListener('click', () => {
      const jsonStr = window.fitStorage.exportData();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fittrack_backup_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      window.fitUI.showToast('📥 Backup exported successfully');
    });
  }

  const importFileInput = document.getElementById('importFileInput');
  if (importFileInput) {
    importFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const success = window.fitStorage.importData(event.target.result);
          if (success) {
            window.fitUI.renderAll();
            window.fitUI.showToast('✅ Data imported successfully!');
          } else {
            alert('Invalid backup JSON file.');
          }
        };
        reader.readAsText(file);
      }
    });
  }

  const resetDataBtn = document.getElementById('resetDataBtn');
  if (resetDataBtn) {
    resetDataBtn.addEventListener('click', () => {
      if (confirm('Are you sure you want to reset all fitness data back to sample defaults?')) {
        window.fitStorage.resetAll();
        window.fitUI.renderAll();
        window.fitUI.showToast('🔄 Reset to default sample data.');
      }
    });
  }

  // 8. PWA Install Prompt Handler
  let deferredPrompt;
  const pwaInstallBanner = document.getElementById('pwaInstallBanner');
  const pwaInstallBtn = document.getElementById('pwaInstallBtn');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (pwaInstallBanner) pwaInstallBanner.style.display = 'flex';
  });

  if (pwaInstallBtn) {
    pwaInstallBtn.addEventListener('click', () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then((choiceResult) => {
          if (choiceResult.outcome === 'accepted') {
            window.fitUI.showToast('🎉 App installed to Home Screen!');
          }
          deferredPrompt = null;
          if (pwaInstallBanner) pwaInstallBanner.style.display = 'none';
        });
      }
    });
  }
});
