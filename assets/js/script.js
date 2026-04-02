/**
 * Smart Study Planner
 * Shared Javascript Logic covering LocalStorage, routing, form validation, and application state.
 */

/* --- 1. State Management & Initialization --- */

// Default dummy content as expected
const defaultCourses = [
    {
        id: 'c1',
        name: 'DSA',
        topics: [
            { id: 't1', title: 'Arrays & Strings', completed: false },
            { id: 't2', title: 'Linked Lists', completed: false }
        ]
    },
    {
        id: 'c2',
        name: 'Aptitude',
        topics: [
            { id: 't3', title: 'Time & Work', completed: false },
            { id: 't4', title: 'Percentages', completed: false }
        ]
    },
    {
        id: 'c3',
        name: 'Computer Fundamentals',
        topics: [
            { id: 't5', title: 'OS Basics', completed: false },
            { id: 't6', title: 'Networking Fundamentals', completed: false }
        ]
    }
];

// Returns data from localStorage or generates the default ones initially
function fetchAppData() {
    const stored = localStorage.getItem('smartStudyData');
    if (stored) {
        return JSON.parse(stored);
    }
    return defaultCourses;
}

// Commits the passed appData object to localStorage
function saveAppData(data) {
    localStorage.setItem('smartStudyData', JSON.stringify(data));
}

let appData = fetchAppData();

/* --- 2. Theme (Light/Dark Mode) Controls --- */

// Called immediately to apply any saved theme preference
function initTheme() {
    const savedTheme = localStorage.getItem('smartStudyTheme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    syncThemeButtons(savedTheme);
}

// Function attached to theme-toggles
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const targetTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', targetTheme);
    localStorage.setItem('smartStudyTheme', targetTheme);
    syncThemeButtons(targetTheme);
}

// Keep the button text in sync with reality
function syncThemeButtons(theme) {
    const themeBtns = document.querySelectorAll('.theme-btn');
    themeBtns.forEach(btn => {
        if(btn.id === 'themeToggle' && btn.parentElement.classList.contains('nav-actions')) {
            // For tiny navbar button
            btn.textContent = theme === 'dark' ? '☀️' : '🌙';
        } else {
            // Default full string
            btn.textContent = theme === 'dark' ? '☀️ Light Mode' : '🌙 Dark Mode';
        }
    });
}

/* --- 3. DOM Ready Handler --- */

document.addEventListener('DOMContentLoaded', () => {
    initTheme();

    const themeBtns = document.querySelectorAll('.theme-btn');
    themeBtns.forEach(btn => btn.addEventListener('click', toggleTheme));

    // Identify if we are on Login or newly integrated Home/Dashboard Page
    const isLogin = document.getElementById('loginForm');
    const landingView = document.getElementById('landingView');
    const dashboardView = document.getElementById('dashboardView');

    if (isLogin) {
        setupLoginPage();
    } else if (landingView && dashboardView) {
        // We are on index.html, run SPA logic
        if (localStorage.getItem('isLoggedIn') === 'true') {
            // Keep the hero home page visible, BUT also show the dashboard below it
            landingView.style.display = 'flex';
            dashboardView.style.display = 'flex';
            
            // Re-style hero slightly so it acts like a header rather than taking full viewport
            landingView.style.minHeight = 'auto';
            landingView.querySelector('.hero').style.padding = '4rem 2rem 2rem 2rem';
            
            setupDashboardPage();
        } else {
            // Not logged in -> hide dashboard, just show hero home
            landingView.style.display = 'flex';
            dashboardView.style.display = 'none';
        }
    } else if (document.getElementById('coursesContainer')) {
        // Fallback for native dashboard.html if navigated directly
        if (localStorage.getItem('isLoggedIn') !== 'true') {
            window.location.href = 'login.html';
            return;
        }
        setupDashboardPage();
    }
});

/* --- 4. Login Page Routine --- */

function setupLoginPage() {
    const form = document.getElementById('loginForm');
    const errorMsg = document.getElementById('loginError');

    form.addEventListener('submit', (e) => {
        e.preventDefault(); // prevent form reload
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();

        // Validation Requirement
        if (!username || !password) {
            errorMsg.textContent = 'Fields must not be empty!';
            return;
        }

        // On success: Flag login state and redirect
        errorMsg.textContent = '';
        localStorage.setItem('isLoggedIn', 'true');
        window.location.href = 'dashboard.html';
    });
}

/* --- 5. Dashboard Logic Routine --- */

let timeInterval;

function setupDashboardPage() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('isLoggedIn');
            clearInterval(timeInterval);
            window.location.href = 'login.html';
        });
    }
    
    initTracking();
    renderCourses();
}

function initTracking() {
    // 1. Streak Tracking
    let streak = parseInt(localStorage.getItem('smartStudyStreak')) || 0;
    const lastLogin = localStorage.getItem('smartStudyLastLogin');
    const today = new Date().toDateString();
    
    if (lastLogin !== today) {
        if (lastLogin) {
            const lastDate = new Date(lastLogin);
            const currentDate = new Date(today);
            const diffTime = Math.abs(currentDate - lastDate);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
            
            if (diffDays === 1) {
                streak++; // Consecutive day
            } else {
                streak = 1; // Broken streak, start over
            }
        } else {
            streak = 1; // First session
        }
        localStorage.setItem('smartStudyLastLogin', today);
        localStorage.setItem('smartStudyStreak', streak);
    }
    
    const streakElem = document.getElementById('streakValue');
    if (streakElem) streakElem.textContent = streak;

    // 2. Time Tracking
    let timeSpent = parseInt(localStorage.getItem('smartStudyTimeSpent')) || 0;
    updateTimeDisplay(timeSpent);
    
    timeInterval = setInterval(() => {
        timeSpent++;
        localStorage.setItem('smartStudyTimeSpent', timeSpent);
        updateTimeDisplay(timeSpent);
    }, 1000);
}

function updateTimeDisplay(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    
    let display = '';
    if (hours > 0) display += hours + 'h ';
    display += minutes + 'm';
    
    if (hours === 0 && minutes === 0) {
        display = totalSeconds + 's';
    } else if (hours === 0) {
        display += ' ' + (totalSeconds % 60) + 's';
    }
    
    const timeElem = document.getElementById('timeSpentValue');
    if(timeElem) timeElem.textContent = display;
}

/**
 * Builds and paints the entire UI array onto the DOM natively.
 * It computes individual progress strings and handles dynamic input listeners.
 */
function renderCourses() {
    const container = document.getElementById('coursesContainer');
    if (!container) return;

    container.innerHTML = ''; // Start clean

    appData.forEach(course => {
        // Metrics calculation
        const total = course.topics.length;
        const completed = course.topics.filter(t => t.completed).length;
        const progressPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

        // Core visual building blocks
        const card = document.createElement('div');
        card.className = 'course-card';

        // 1. Template generation block (Using backticks for cleanliness)
        card.innerHTML = `
            <div class="course-header">
                <span class="course-title">${course.name}</span>
                <span class="progress-text">${completed} / ${total} topics completed</span>
            </div>
            
            <!-- Progress Bar Visualization -->
            <div class="progress-bar-container">
                <div class="progress-bar" style="width: ${progressPercent}%"></div>
            </div>
            
            <div class="add-topic-container">
                <input type="text" id="input-${course.id}" placeholder="New topic name..." />
                <button class="btn add-btn" onclick="addTopic('${course.id}')">Add Topic</button>
            </div>
            
            <ul class="topics-list" id="list-${course.id}"></ul>
        `;

        // Immediately attach the course skeleton to DOM early so we can select its generated children
        container.appendChild(card);

        // 2. Loop through nested topics array and weave them in
        const listContainer = card.querySelector(`#list-${course.id}`);
        course.topics.forEach(topic => {
            const li = document.createElement('li');
            li.className = 'topic-item';
            
            li.innerHTML = `
                <div class="topic-left">
                    <input type="checkbox" ${topic.completed ? 'checked' : ''} onchange="toggleTopic('${course.id}', '${topic.id}')" />
                    <span class="topic-text ${topic.completed ? 'completed' : ''}">${topic.title}</span>
                </div>
                <button class="delete-btn" onclick="deleteTopic('${course.id}', '${topic.id}')">✖</button>
            `;
            listContainer.appendChild(li);
        });
        
        // Quality of life feature: Allow appending topics using the enter key stroke
        const inputField = card.querySelector(`#input-${course.id}`);
        if(inputField) {
            inputField.addEventListener('keypress', function (e) {
                if (e.key === 'Enter') {
                    addTopic(course.id);
                }
            });
        }
    });
}

/* --- 6. Global Action Mutations functions --- */
// Exposed to window so they can be called nicely by pure inline HTML events that were dynamically generated

window.addTopic = function(courseId) {
    const input = document.getElementById(`input-${courseId}`);
    const title = input.value.trim();
    if (!title) return; // ignore empty creations

    const courseIndex = appData.findIndex(c => c.id === courseId);
    if (courseIndex > -1) {
        // Appends to data structure natively
        appData[courseIndex].topics.push({
            id: 't' + Date.now(), // generating unique mock-ID safely
            title: title,
            completed: false
        });
        
        saveAppData(appData);
        renderCourses(); // visually refresh mapping
    }
};

window.toggleTopic = function(courseId, topicId) {
    const courseIndex = appData.findIndex(c => c.id === courseId);
    if (courseIndex > -1) {
        const topicIndex = appData[courseIndex].topics.findIndex(t => t.id === topicId);
        if (topicIndex > -1) {
            // Flip the boolean
            appData[courseIndex].topics[topicIndex].completed = !appData[courseIndex].topics[topicIndex].completed;
            
            saveAppData(appData);
            renderCourses();
        }
    }
};

window.deleteTopic = function(courseId, topicId) {
    const courseIndex = appData.findIndex(c => c.id === courseId);
    if (courseIndex > -1) {
        // Rebuild the topics array without this specific item
        appData[courseIndex].topics = appData[courseIndex].topics.filter(t => t.id !== topicId);
        
        saveAppData(appData);
        renderCourses();
    }
};
