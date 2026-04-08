let currentSubject = "";
let currentTopic = "";
let currentChapterText = "";

let currentState = localStorage.getItem("state") || "";
let currentCurriculum = localStorage.getItem("curriculum") || "";
let currentGrade = localStorage.getItem("grade") || "";

// Configuration for different environments
const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
    ? 'http://localhost:8080' 
    : 'https://smartprep-ai-work.onrender.com';

// ============= MAIN DOM LOADED EVENT =============
document.addEventListener("DOMContentLoaded", () => {
    console.log("✅ DOM fully loaded.");

    // Initialize for topic-view.html
    if (window.location.pathname.includes('topic-view.html')) {
        currentSubject = localStorage.getItem('currentSubject');
        currentTopic = localStorage.getItem('currentTopic');
        currentChapterText = localStorage.getItem('currentChapterText');
        currentState = localStorage.getItem('state');
        currentCurriculum = localStorage.getItem('curriculum');
        currentGrade = localStorage.getItem('grade');
    }

    // Display timetable if on timetable.html
    if (window.location.pathname.includes('timetable.html')) {
        const timeSlots = JSON.parse(localStorage.getItem('timeSlots') || '[]');
        if (timeSlots.length > 0) {
            displayTimetable(timeSlots);
        } else {
            console.log("❌ No time slots found.");
        }
    }

    // Initialize topics page
    if (window.location.pathname.includes('topics.html')) {
        initializeTopicsPage();
    }

    // Initialize timetable-setup.html
    if (window.location.pathname.includes("timetable-setup.html")) {
        const subjects = JSON.parse(localStorage.getItem("subjects") || "[]");
        displaySubjects(subjects);
    }

    // Save dropdown values to localStorage
    ["state", "curriculum", "grade"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", function () {
                localStorage.setItem(id, this.value);
            });
        }
    });
});

// ============= FETCH AND REDIRECT =============
async function fetchAndRedirect() {
    const state = document.getElementById("state").value;
    const curriculum = document.getElementById("curriculum").value;
    const grade = document.getElementById("grade").value;

    localStorage.setItem("state", state);
    localStorage.setItem("curriculum", curriculum);
    localStorage.setItem("grade", grade);

    console.log("📌 Fetching with:", { state, curriculum, grade, API_BASE_URL });

    try {
        const url = `${API_BASE_URL}/get-subjects?state=${encodeURIComponent(state)}&curriculum=${encodeURIComponent(curriculum)}&grade=${encodeURIComponent(grade)}`;
        console.log("🔗 Fetch URL:", url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            console.error(`❌ HTTP error! Status: ${response.status}`);
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        console.log("✅ Subjects received:", data.subjects);
        
        localStorage.setItem("subjects", JSON.stringify(data.subjects));
        window.location.href = 'loading.html';
    } catch (error) {
        console.error("❌ Error fetching subjects:", error);
        alert(`Failed to fetch subjects: ${error.message}`);
    }
}

// ============= FETCH SUBJECTS =============
async function fetchSubjects() {
    const state = document.getElementById("state").value;
    const curriculum = document.getElementById("curriculum").value;
    const grade = document.getElementById("grade").value;

    localStorage.setItem("state", state);
    localStorage.setItem("curriculum", curriculum);
    localStorage.setItem("grade", grade);

    console.log("📌 Fetching Subjects with:", { state, curriculum, grade, API_BASE_URL });

    try {
        const url = `${API_BASE_URL}/get-subjects?state=${encodeURIComponent(state)}&curriculum=${encodeURIComponent(curriculum)}&grade=${encodeURIComponent(grade)}`;
        console.log("🔗 Fetch URL:", url);
        
        const response = await fetch(url);
        
        if (!response.ok) {
            console.error(`❌ HTTP error! Status: ${response.status}`);
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const data = await response.json();
        const subjects = data.subjects;

        console.log(`✅ Fetched ${subjects.length} subjects:`, subjects);
        displaySubjects(subjects);
        localStorage.setItem("totalSubjects", subjects.length);
    } catch (error) {
        console.error("❌ Error fetching subjects:", error);
        alert(`Failed to fetch subjects: ${error.message}`);
    }
}

// ============= DISPLAY SUBJECTS =============
function displaySubjects(subjects) {
    const container = document.getElementById("subject-container");
    if (!container) return;
    
    container.innerHTML = "";
    subjects.forEach(subject => {
        const div = document.createElement("div");
        div.innerHTML = `
            <input type="checkbox" class="subject-checkbox" onchange="togglePriorityInput(this)">
            <label>${subject}</label>
            <input type="number" class="priority" min="1" max="10" value="1" style="display: none;">
        `;
        container.appendChild(div);
    });
}

function togglePriorityInput(checkbox) {
    const priorityInput = checkbox.nextElementSibling.nextElementSibling;
    priorityInput.style.display = checkbox.checked ? "inline-block" : "none";
}

// ============= GENERATE TIMETABLE =============
function generateTimetable() {
    try {
        const subjects = document.querySelectorAll("#subject-container div");
        const selectedSubjects = [];

        const schoolStart = document.getElementById("college-start-time").value || "09:00";
        const schoolEnd = document.getElementById("college-end-time").value || "17:00";

        console.log("School timings:", { schoolStart, schoolEnd });

        subjects.forEach(subjectDiv => {
            const checkbox = subjectDiv.querySelector(".subject-checkbox");
            if (checkbox.checked) {
                const subjectName = subjectDiv.querySelector("label").innerText;
                const priorityInput = subjectDiv.querySelector(".priority");
                const priorityValue = parseInt(priorityInput.value, 10);
                selectedSubjects.push({
                    subject: subjectName,
                    priority: priorityValue
                });
            }
        });

        console.log("Selected subjects:", selectedSubjects);

        if (selectedSubjects.length === 0) {
            alert("Please select at least one subject!");
            return;
        }

        selectedSubjects.sort((a, b) => a.priority - b.priority);
        console.log("Sorted subjects by priority:", selectedSubjects);

        const timeSlots = generateTimeSlots(selectedSubjects, schoolStart, schoolEnd);
        console.log("Generated time slots:", timeSlots);

        localStorage.setItem("timeSlots", JSON.stringify(timeSlots));
        window.open("timetable.html", "_blank");
    } catch (error) {
        console.error("Error generating timetable:", error);
        alert("Error generating timetable. Please try again.");
    }
}

// ============= GENERATE TIME SLOTS =============
function generateTimeSlots(subjects, schoolStart, schoolEnd) {
    const dayStart = "05:00";
    const dayEnd = "23:00";
    const beforeSchoolStart = addMinutes(schoolStart, -30);
    const afterSchoolEnd = addMinutes(schoolEnd, 30);

    const meals = [
        { time: addMinutes(schoolStart, -30), duration: 30, label: "Breakfast" },
        { time: afterSchoolEnd, duration: 30, label: "Evening Snacks" },
        { time: "20:00", duration: 45, label: "Dinner" }
    ];

    let slots = [];

    meals.forEach(meal => {
        slots.push({
            from: meal.time,
            to: addMinutes(meal.time, meal.duration),
            subject: meal.label,
            isMeal: true
        });
    });

    subjects.sort((a, b) => a.priority - b.priority);

    const studyPeriods = [
        { start: dayStart, end: beforeSchoolStart, label: "Early Morning" },
        { start: addMinutes(afterSchoolEnd, 30), end: "20:00", label: "Evening" },
        { start: "20:45", end: dayEnd, label: "Night" }
    ];

    const isSlotAvailable = (start, end) => {
        const mealConflict = meals.some(meal => 
            isTimeOverlap(start, end, meal.time, addMinutes(meal.time, meal.duration))
        );
        const slotConflict = slots.some(slot => 
            isTimeOverlap(start, end, slot.from, slot.to)
        );
        const schoolConflict = isTimeOverlap(start, end, schoolStart, schoolEnd);
        return !mealConflict && !slotConflict && !schoolConflict;
    };

    const getNextAvailableTime = (currentTime, endTime) => {
        while (currentTime < endTime) {
            const slotEnd = addMinutes(currentTime, 45);
            if (isSlotAvailable(currentTime, slotEnd)) {
                return currentTime;
            }
            currentTime = addMinutes(currentTime, 15);
        }
        return null;
    };

    let subjectIndex = 0;
    let remainingSubjects = [...subjects];

    studyPeriods.forEach(period => {
        let currentTime = period.start;
        while (currentTime < period.end && remainingSubjects.length > 0) {
            const nextTime = getNextAvailableTime(currentTime, period.end);
            if (!nextTime) break;
            const subject = remainingSubjects[0];
            const slotEnd = addMinutes(nextTime, 45);
            slots.push({
                from: nextTime,
                to: slotEnd,
                subject: subject.subject,
                priority: subject.priority
            });
            remainingSubjects = remainingSubjects.slice(1);
            currentTime = addMinutes(slotEnd, 15);
        }
    });

    studyPeriods.forEach(period => {
        let currentTime = period.start;
        while (currentTime < period.end) {
            const nextTime = getNextAvailableTime(currentTime, period.end);
            if (!nextTime) {
                currentTime = addMinutes(currentTime, 15);
                continue;
            }
            const subject = subjects[subjectIndex % subjects.length];
            const slotEnd = addMinutes(nextTime, 45);
            slots.push({
                from: nextTime,
                to: slotEnd,
                subject: subject.subject,
                priority: subject.priority
            });
            subjectIndex++;
            currentTime = addMinutes(slotEnd, 15);
        }
    });

    slots.sort((a, b) => {
        const timeA = a.from.split(':').map(Number);
        const timeB = b.from.split(':').map(Number);
        return (timeA[0] * 60 + timeA[1]) - (timeB[0] * 60 + timeB[1]);
    });

    console.log("Subject distribution in timetable:");
    subjects.forEach(subject => {
        const count = slots.filter(slot => slot.subject === subject.subject).length;
        console.log(`${subject.subject} (Priority ${subject.priority}): ${count} slot(s)`);
    });

    return slots;
}

// ============= TIME UTILITIES =============
function isTimeOverlap(start1, end1, start2, end2) {
    return start1 < end2 && end1 > start2;
}

function addMinutes(time, minutes) {
    let [hours, mins] = time.split(':').map(Number);
    let totalMins = hours * 60 + mins + minutes;
    let newHours = Math.floor(totalMins / 60);
    let newMins = totalMins % 60;
    return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}`;
}

function formatTime(time) {
    const [hours, minutes] = time.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`;
}

// ============= DISPLAY TIMETABLE =============
function displayTimetable(slots) {
    console.log("📅 Displaying timetable with slots:", slots);
    const container = document.getElementById('timetable-container');
    if (!container) {
        console.error("❌ Timetable container not found");
        return;
    }

    const table = document.createElement('table');
    table.className = 'timetable';

    const headerRow = document.createElement('tr');
    headerRow.innerHTML = `<th>FROM</th><th>TO</th><th>SUBJECT</th>`;
    table.appendChild(headerRow);

    slots.forEach(slot => {
        const row = document.createElement('tr');
        
        const fromCell = document.createElement('td');
        fromCell.className = 'time-cell';
        fromCell.textContent = formatTime(slot.from);
        
        const toCell = document.createElement('td');
        toCell.className = 'time-cell';
        toCell.textContent = formatTime(slot.to);
        
        const subjectCell = document.createElement('td');
        
        if (slot.isMeal) {
            subjectCell.className = 'meal-cell';
            subjectCell.innerHTML = `🍽️ ${slot.subject}`;
        } else {
            subjectCell.className = 'subject-cell';
            if (slot.subject) {
                const subjectLink = document.createElement('span');
                subjectLink.className = 'clickable-subject';
                subjectLink.innerHTML = `${slot.subject} <span class="priority-indicator">Priority ${slot.priority}</span>`;
                
                subjectLink.onclick = async () => {
                    console.log("🔍 Subject clicked:", slot.subject);
                    try {
                        localStorage.removeItem('currentChapterText');
                        localStorage.removeItem('currentSubject');
                        localStorage.removeItem('currentTopic');
                        localStorage.removeItem('currentTopics');
                        
                        localStorage.setItem('currentSubject', slot.subject);
                        console.log("✅ Stored current subject:", slot.subject);
                        
                        const loadingDiv = document.createElement('div');
                        loadingDiv.className = 'loading-overlay';
                        loadingDiv.innerHTML = `
                            <div class="loading-spinner"></div>
                            <div class="loading-text">Loading topics for ${slot.subject}...</div>
                        `;
                        document.body.appendChild(loadingDiv);
                        
                        await fetchTopics(slot.subject);
                        document.body.removeChild(loadingDiv);
                    } catch (error) {
                        console.error("❌ Error handling subject click:", error);
                        alert("Failed to load subject topics. Please try again.");
                    }
                };
                subjectCell.appendChild(subjectLink);
            } else {
                subjectCell.textContent = 'Break';
                subjectCell.classList.add('break-cell');
            }
        }
        
        row.appendChild(fromCell);
        row.appendChild(toCell);
        row.appendChild(subjectCell);
        table.appendChild(row);
    });

    container.innerHTML = '';
    container.appendChild(table);

    const backButton = document.createElement('button');
    backButton.className = 'back-button';
    backButton.textContent = 'Back to Setup';
    backButton.onclick = () => {
        window.location.href = 'timetable-setup.html';
    };
    container.appendChild(backButton);

    if (!document.querySelector('#loading-styles')) {
        const style = document.createElement('style');
        style.id = 'loading-styles';
        style.textContent = `
            .loading-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(255, 255, 255, 0.9);
                display: flex;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                z-index: 9999;
            }
            .loading-spinner {
                border: 4px solid #f3f3f3;
                border-top: 4px solid #3498db;
                border-radius: 50%;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin-bottom: 20px;
            }
            .loading-text {
                color: #2c3e50;
                font-size: 1.2em;
                text-align: center;
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        `;
        document.head.appendChild(style);
    }

    console.log("📊 Schedule Summary:");
    console.log("Total slots:", slots.length);
    console.log("Time range:", formatTime(slots[0].from), "to", formatTime(slots[slots.length - 1].to));
    const studySlots = slots.filter(slot => !slot.isMeal && slot.subject && slot.subject !== 'Break').length;
    const mealSlots = slots.filter(slot => slot.isMeal).length;
    console.log("Study slots:", studySlots);
    console.log("Meal breaks:", mealSlots);
}

// ============= FETCH TOPICS =============
async function fetchTopics(subject) {
    try {
        console.log("📚 Starting topic fetch for:", subject);
        localStorage.setItem('currentSubject', subject);
        localStorage.removeItem('currentTopics');
        localStorage.removeItem('currentChapterText');
        localStorage.removeItem('currentTopic');
        
        const state = localStorage.getItem("state");
        const curriculum = localStorage.getItem("curriculum");
        const grade = localStorage.getItem("grade");

        if (!state || !curriculum || !grade || !subject) {
            throw new Error(`Missing required data`);
        }

        console.log("🌐 Fetching from API with:", { state, curriculum, grade, subject });

        const response = await fetch(`${API_BASE_URL}/get-topics?${new URLSearchParams({
            state, curriculum, grade, subject
        })}`);
        
        if (!response.ok) {
            throw new Error(`API Error: ${response.status} - ${response.statusText}`);
        }

        const data = await response.json();
        console.log("📦 Received topics data:", data);

        if (!data || !data.topics || !Array.isArray(data.topics)) {
            throw new Error("Invalid data format received from server");
        }

        if (data.topics.length === 0) {
            throw new Error("No topics available for this subject");
        }

        localStorage.setItem('currentTopics', JSON.stringify(data.topics));
        const storedTopics = localStorage.getItem('currentTopics');
        const parsedTopics = JSON.parse(storedTopics || 'null');
        
        if (!parsedTopics || !Array.isArray(parsedTopics) || parsedTopics.length === 0) {
            throw new Error("Failed to store topics data");
        }

        console.log("✅ Topics data stored successfully");
        window.location.href = 'topics.html';
    } catch (error) {
        console.error("❌ Error in fetchTopics:", error);
        localStorage.removeItem('currentSubject');
        throw error;
    }
}

// ============= INITIALIZE TOPICS PAGE =============
function initializeTopicsPage() {
    try {
        console.log("🔍 Initializing topics page...");
        
        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.classList.remove('active');
            transition.style.display = 'none';
        }
        
        const currentSubject = localStorage.getItem('currentSubject');
        const topicsData = localStorage.getItem('currentTopics');

        if (!currentSubject) {
            throw new Error("No subject selected. Please select a subject from the timetable.");
        }

        if (!topicsData) {
            console.log("🔄 No topics found, attempting to fetch topics for:", currentSubject);
            fetchTopics(currentSubject).catch(e => {
                console.error("❌ Failed to fetch topics:", e);
                throw new Error("Failed to load topics. Please try selecting the subject again.");
            });
            return;
        }

        let topics = JSON.parse(topicsData);
        
        if (!Array.isArray(topics) || topics.length === 0) {
            throw new Error("Invalid or empty topics data");
        }

        document.title = `Topics - ${currentSubject}`;
        const heading = document.querySelector('h2');
        if (heading) {
            heading.textContent = `${currentSubject} Topics`;
        }

        const topicsList = document.getElementById('topics-list');
        if (!topicsList) {
            throw new Error("Topics container not found");
        }

        topicsList.innerHTML = '';

        topics.forEach((topic, index) => {
            const topicElement = document.createElement('div');
            topicElement.className = 'topic-item';
            topicElement.style.opacity = '0';
            topicElement.style.transform = 'translateY(20px)';
            topicElement.style.transition = 'all 0.3s ease';
            topicElement.style.transitionDelay = `${index * 0.05}s`;
            topicElement.innerHTML = `
                <span class="topic-number">${index + 1}.</span>
                <span class="topic-text">${topic}</span>
            `;
            
            topicElement.addEventListener('click', () => {
                handleTopicClickWithTransition(topic, currentSubject);
            });

            topicsList.appendChild(topicElement);
            setTimeout(() => {
                topicElement.style.opacity = '1';
                topicElement.style.transform = 'translateY(0)';
            }, 50);
        });

        console.log("✅ Topics page initialized successfully with", topics.length, "topics");

        setTimeout(() => {
            const container = document.querySelector('.container');
            if (container) {
                container.classList.add('visible');
            }
        }, 100);
    } catch (error) {
        console.error("❌ Error initializing topics page:", error);
        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.classList.remove('active');
            transition.style.display = 'none';
        }
        
        const container = document.querySelector('.container');
        if (container) {
            container.innerHTML = `
                <h2>Error Loading Topics</h2>
                <div class="error-message">
                    <p>${error.message}</p>
                </div>
                <button onclick="window.location.href='timetable.html'" class="back-button">
                    Back to Timetable
                </button>
            `;
        }
    }
}

// ============= HANDLE TOPIC CLICK =============
async function handleTopicClick(topic, subject) {
    try {
        console.log("🔍 Starting content fetch for:", { topic, subject });
        
        const state = localStorage.getItem("state");
        const curriculum = localStorage.getItem("curriculum");
        const grade = localStorage.getItem("grade");

        if (!state || !curriculum || !grade) {
            throw new Error("Missing required data");
        }

        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.style.display = 'flex';
            transition.classList.add('active');
            transition.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="loading-text">Loading content for ${subject} - ${topic}...</div>
            `;
        }

        localStorage.setItem('currentSubject', subject);
        localStorage.setItem('currentTopic', topic);

        const response = await fetch(`${API_BASE_URL}/api/get-chapter-content`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ topic, subject, state, curriculum, grade })
        });

        if (!response.ok) {
            throw new Error(`Failed to fetch content: ${response.status}`);
        }

        const data = await response.json();
        if (!data.content) {
            throw new Error("No content received from server");
        }

        localStorage.setItem('currentChapterText', data.content);
        window.location.href = 'topic-view.html';
    } catch (error) {
        console.error("❌ Error in handleTopicClick:", error);
        localStorage.removeItem('currentChapterText');
        localStorage.removeItem('currentSubject');
        localStorage.removeItem('currentTopic');
        
        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.classList.remove('active');
            transition.style.display = 'none';
        }
        
        alert(`${error.message}\n\nIf this error persists, please:\n1. Ensure the server is running\n2. Try refreshing the page\n3. Clear your browser data`);
    }
}

async function handleTopicClickWithTransition(topic, subject) {
    try {
        console.log("🔍 Topic selected:", { topic, subject });
        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.style.display = 'flex';
            transition.classList.add('active');
            transition.innerHTML = `
                <div class="loading-spinner"></div>
                <div class="loading-text">Loading content for ${subject} - ${topic}...</div>
            `;
        }
        await handleTopicClick(topic, subject);
    } catch (error) {
        console.error("❌ Error in handleTopicClickWithTransition:", error);
        const transition = document.getElementById('pageTransition');
        if (transition) {
            transition.classList.remove('active');
            transition.style.display = 'none';
        }
        alert(`Failed to load topic content: ${error.message}\nPlease try again.`);
    }
}

// ============= GENERATE SUMMARY =============
async function generateSummary() {
    try {
        const data = {
            subject: localStorage.getItem('currentSubject'),
            topic: localStorage.getItem('currentTopic'),
            chapterText: localStorage.getItem('currentChapterText'),
            numPoints: parseInt(localStorage.getItem('numSummary')) || 5
        };

        if (!data.subject || !data.topic || !data.chapterText) {
            throw new Error("Missing required data. Please select a topic first.");
        }

        const container = document.getElementById("summary-container");
        if (container) {
            container.innerHTML = '<div class="loading-message">Generating Summary...</div>';
        }

        const response = await fetch(`${API_BASE_URL}/api/generate-summary`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                content: data.chapterText,
                numPoints: data.numPoints,
                topic: data.topic,
                subject: data.subject
            })
        });

        if (!response.ok) {
            throw new Error("Failed to generate summary");
        }

        const responseData = await response.json();
        if (!responseData.summary) {
            throw new Error("No summary received");
        }

        if (container) {
            container.innerHTML = `<h2>Summary for ${data.subject} - ${data.topic}</h2>`;
            const bulletPoints = responseData.summary.split('\n').filter(line => line.trim() !== '');
            bulletPoints.forEach(point => {
                const div = document.createElement("div");
                div.className = 'summary-point';
                div.textContent = point.replace(/^\d+[\.\)]\s*/, '').trim();
                container.appendChild(div);
            });
        }
    } catch (error) {
        console.error("❌ Error generating summary:", error);
        const container = document.getElementById("summary-container");
        if (container) {
            container.innerHTML = `<p class="error-message">${error.message}</p>`;
        }
    }
}

// ============= GENERATE MCQs =============
async function generateMCQs() {
    try {
        const data = {
            subject: localStorage.getItem('currentSubject'),
            topic: localStorage.getItem('currentTopic'),
            state: localStorage.getItem('state'),
            curriculum: localStorage.getItem('curriculum'),
            grade: localStorage.getItem('grade'),
            chapterText: localStorage.getItem('currentChapterText'),
            numQuestions: parseInt(localStorage.getItem('numQuestions')) || 5
        };

        const missingFields = [];
        if (!data.subject) missingFields.push('subject');
        if (!data.topic) missingFields.push('topic');
        if (!data.chapterText) missingFields.push('chapter content');
        if (!data.state) missingFields.push('state');
        if (!data.curriculum) missingFields.push('curriculum');
        if (!data.grade) missingFields.push('grade');

        if (missingFields.length > 0) {
            throw new Error(`Missing required data: ${missingFields.join(', ')}`);
        }

        const container = document.getElementById("mcq-container");
        if (container) {
            container.innerHTML = `
                <div class="loading-message">
                    <div class="loading-spinner"></div>
                    <p>Generating ${data.numQuestions} MCQs...</p>
                </div>`;
        }

        const response = await fetch(`${API_BASE_URL}/api/generate-mcq`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error('Failed to generate MCQs');
        }

        const mcqData = await response.json();
        if (!mcqData || !mcqData.questions) {
            throw new Error('No questions were generated');
        }

        const questionsArray = mcqData.questions.split('\n\n').filter(q => q.trim()).map(questionBlock => {
            const lines = questionBlock.split('\n');
            const questionText = lines[0].replace(/^\d+[\.\)]?\s*/, '').trim();
            const options = lines.slice(1, 5).map(opt => opt.trim());
            const correctAnswerText = options.find(opt => opt.includes('✓'))?.replace(' ✓', '') || options[0];
            return {
                question: questionText,
                options: options.map(opt => opt.replace(' ✓', '')),
                correctAnswer: correctAnswerText
            };
        });

        if (container) {
            container.innerHTML = `
                <h2>${data.subject} - ${data.topic}</h2>
                ${questionsArray.map((question, index) => `
                    <div class="mcq-question">
                        <div class="question-text">Q${index + 1}. ${question.question || 'No Question'}</div>
                        <div class="options-container">
                            ${question.options.map((option, optIndex) => `
                                <div class="option-item">
                                    <span>${String.fromCharCode(65 + optIndex)}. ${option}</span>
                                </div>
                            `).join('')}
                        </div>
                        <div class="correct-answer-container">
                            <div class="flip-card" onclick="this.classList.toggle('flipped')">
                                <div class="flip-front">Show Answer</div>
                                <div class="flip-back">Answer: ${String.fromCharCode(65 + question.options.indexOf(question.correctAnswer))}</div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            `;
        }
    } catch (error) {
        console.error("❌ Error in generateMCQs:", error);
        const container = document.getElementById('mcq-container');
        if (container) {
            container.innerHTML = `
                <div class="error-message">
                    <p>${error.message}</p>
                    <button onclick="window.location.reload()" class="retry-button">Try Again</button>
                </div>
            `;
        }
    }
}