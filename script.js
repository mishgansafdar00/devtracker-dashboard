// script.js
(function() {
  "use strict";

  // ----- DOM refs -----
  const taskInput = document.getElementById('taskInput');
  const addTaskBtn = document.getElementById('addTaskBtn');
  const taskList = document.getElementById('taskList');
  const taskCounter = document.getElementById('taskCounter');

  const timerDisplay = document.getElementById('timerDisplay');
  const timerStartBtn = document.getElementById('timerStartBtn');
  const timerPauseBtn = document.getElementById('timerPauseBtn');
  const timerResetBtn = document.getElementById('timerResetBtn');

  const noteInput = document.getElementById('noteInput');
  const noteSavedStatus = document.getElementById('noteSavedStatus');
  const noteTimestamp = document.getElementById('noteTimestamp');

  const hoursInput = document.getElementById('hoursInput');
  const addHoursBtn = document.getElementById('addHoursBtn');
  const resetHoursBtn = document.getElementById('resetHoursBtn');
  const todayHoursSpan = document.getElementById('todayHours');
  const weekHoursSpan = document.getElementById('weekHours');
  const weekAvgLabel = document.getElementById('weekAvgLabel');

  const darkToggle = document.getElementById('darkModeToggle');
  const modeLabel = document.getElementById('modeLabel');

  const chartBars = document.getElementById('chartBars');

  // ----- STATE -----
  let tasks = [];
  let timerSeconds = 25 * 60;
  let timerInterval = null;
  let timerRunning = false;

  let notes = { text: '', timestamp: new Date().toLocaleTimeString() };

  // coding hours: array of 7 days (Mon-Sun). [monday=0 ... sunday=6]
  let weekHours = [0, 0, 0, 0, 0, 0, 0]; 

  // ----- helpers -----
  function getTodayIndex() {
    // Monday=0 ... Sunday=6
    const d = new Date();
    let day = d.getDay(); // 0=sun
    return day === 0 ? 6 : day - 1;
  }

  function updateHoursUI() {
    const todayIdx = getTodayIndex();
    const todayVal = weekHours[todayIdx] || 0;
    todayHoursSpan.textContent = todayVal.toFixed(1);

    const totalWeek = weekHours.reduce((a,b) => a + b, 0);
    weekHoursSpan.textContent = totalWeek.toFixed(1);
    const avg = totalWeek / 7;
    weekAvgLabel.textContent = avg.toFixed(1);

    // update chart bars
    const maxVal = Math.max(...weekHours, 1);
    const barItems = chartBars.querySelectorAll('.chart-bar-item');
    weekHours.forEach((val, idx) => {
      if (barItems[idx]) {
        const bar = barItems[idx].querySelector('.bar');
        const percent = (val / maxVal) * 90 + 6; // min 6px
        bar.style.height = Math.max(6, percent) + 'px';
      }
    });
  }

  // ----- TASKS -----
  function renderTasks() {
    taskList.innerHTML = '';
    if (tasks.length === 0) {
      taskList.innerHTML = '<li class="empty-state">✨ No tasks yet — add one above</li>';
      taskCounter.textContent = '0';
      return;
    }
    tasks.forEach((t, index) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="task-text">${t}</span>
        <button class="delete-btn" data-index="${index}"><i class="fas fa-trash-alt"></i></button>
      `;
      taskList.appendChild(li);
    });
    taskCounter.textContent = tasks.length;

    // delete events
    document.querySelectorAll('.task-list .delete-btn').forEach(btn => {
      btn.addEventListener('click', function(e) {
        const idx = parseInt(this.dataset.index, 10);
        tasks.splice(idx, 1);
        renderTasks();
        saveToLocalStorage();
      });
    });
  }

  function addTask() {
    const val = taskInput.value.trim();
    if (!val) return;
    tasks.push(val);
    taskInput.value = '';
    renderTasks();
    saveToLocalStorage();
  }

  // ----- POMODORO -----
  function updateTimerDisplay() {
    const mins = Math.floor(timerSeconds / 60);
    const secs = timerSeconds % 60;
    timerDisplay.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function startTimer() {
    if (timerInterval) return;
    timerRunning = true;
    timerInterval = setInterval(() => {
      if (timerSeconds <= 0) {
        clearInterval(timerInterval);
        timerInterval = null;
        timerRunning = false;
        alert('⏰ Pomodoro complete! Take a break.');
        return;
      }
      timerSeconds--;
      updateTimerDisplay();
    }, 1000);
  }

  function pauseTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning = false;
  }

  function resetTimer() {
    pauseTimer();
    timerSeconds = 25 * 60;
    updateTimerDisplay();
  }

  // ----- NOTES (auto-save) -----
  function saveNote() {
    const text = noteInput.value;
    notes.text = text;
    notes.timestamp = new Date().toLocaleTimeString();
    noteTimestamp.textContent = notes.timestamp;
    noteSavedStatus.innerHTML = '<i class="fas fa-check-circle" style="color: var(--success);"></i> saved';
    saveToLocalStorage();
    setTimeout(() => {
      noteSavedStatus.innerHTML = '<i class="far fa-check-circle"></i> saved';
    }, 1600);
  }

  // ----- LOCAL STORAGE -----
  function saveToLocalStorage() {
    const data = {
      tasks,
      weekHours,
      notesText: notes.text,
      notesTimestamp: notes.timestamp,
    };
    localStorage.setItem('devtracker_data', JSON.stringify(data));
  }

  function loadFromLocalStorage() {
    const raw = localStorage.getItem('devtracker_data');
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      if (data.tasks) tasks = data.tasks;
      if (data.weekHours && data.weekHours.length === 7) weekHours = data.weekHours;
      if (data.notesText !== undefined) {
        notes.text = data.notesText;
        noteInput.value = data.notesText;
      }
      if (data.notesTimestamp) {
        notes.timestamp = data.notesTimestamp;
        noteTimestamp.textContent = data.notesTimestamp;
      }
      return true;
    } catch (e) { return false; }
  }

  // ----- DARK MODE -----
  function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    modeLabel.textContent = isDark ? 'Light' : 'Dark';
    darkToggle.querySelector('i').className = isDark ? 'fas fa-sun' : 'fas fa-moon';
    localStorage.setItem('devtracker_theme', isDark ? 'dark' : 'light');
  }

  function loadTheme() {
    const theme = localStorage.getItem('devtracker_theme');
    if (theme === 'dark') {
      document.body.classList.add('dark');
      modeLabel.textContent = 'Light';
      darkToggle.querySelector('i').className = 'fas fa-sun';
    } else {
      document.body.classList.remove('dark');
      modeLabel.textContent = 'Dark';
      darkToggle.querySelector('i').className = 'fas fa-moon';
    }
  }

  // ----- init chart bars (static 7) -----
  function initChartBars() {
    chartBars.innerHTML = '';
    const days = ['M','T','W','T','F','S','S'];
    days.forEach((label, i) => {
      const div = document.createElement('div');
      div.className = 'chart-bar-item';
      div.innerHTML = `<div class="bar" style="height:6px;"></div><span class="bar-label">${label}</span>`;
      chartBars.appendChild(div);
    });
  }

  // ----- EVENT BINDINGS -----
  addTaskBtn.addEventListener('click', addTask);
  taskInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addTask(); });

  timerStartBtn.addEventListener('click', startTimer);
  timerPauseBtn.addEventListener('click', pauseTimer);
  timerResetBtn.addEventListener('click', resetTimer);

  noteInput.addEventListener('input', saveNote);

  addHoursBtn.addEventListener('click', function() {
    let val = parseFloat(hoursInput.value);
    if (isNaN(val) || val < 0) val = 0;
    const idx = getTodayIndex();
    weekHours[idx] = (weekHours[idx] || 0) + val;
    hoursInput.value = '';
    updateHoursUI();
    saveToLocalStorage();
  });

  resetHoursBtn.addEventListener('click', function() {
    if (confirm('Reset all coding hours for this week?')) {
      weekHours = [0,0,0,0,0,0,0];
      updateHoursUI();
      saveToLocalStorage();
    }
  });

  darkToggle.addEventListener('click', toggleDarkMode);

  // ----- INIT -----
  initChartBars();
  const loaded = loadFromLocalStorage();
  renderTasks();
  updateTimerDisplay();
  if (!loaded) {
    // default notes
    noteInput.value = '📌 Welcome to DevTracker! Track your tasks, code, and progress.';
    notes.text = noteInput.value;
    notes.timestamp = new Date().toLocaleTimeString();
    noteTimestamp.textContent = notes.timestamp;
    // default week hours sample
    weekHours = [1.5, 2.0, 0.5, 3.0, 2.5, 1.0, 0.2];
  } else {
    // ensure notes text is set
    if (notes.text) noteInput.value = notes.text;
    if (notes.timestamp) noteTimestamp.textContent = notes.timestamp;
  }
  updateHoursUI();
  loadTheme();
  saveToLocalStorage();

  // extra: auto-save note on page unload
  window.addEventListener('beforeunload', function() {
    saveNote();
  });
})();