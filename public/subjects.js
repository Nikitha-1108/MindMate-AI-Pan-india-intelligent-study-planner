
// ================= LOAD SUBJECTS =================

document.addEventListener("DOMContentLoaded", async function () {

    const subjectList = document.getElementById("subject-list");

    if (!subjectList) {
        console.error("❌ subject-list element missing");
        return;
    }

    const state = localStorage.getItem("state");
    const curriculum = localStorage.getItem("curriculum");
    const grade = localStorage.getItem("grade");

    console.log("📌 Loading subjects for:", { state, curriculum, grade });

    if (!state || !curriculum || !grade) {
        subjectList.innerHTML = "<li>Missing state / board / class</li>";
        return;
    }

    try {

        const response = await fetch(
            `/get-subjects?state=${encodeURIComponent(state)}&curriculum=${encodeURIComponent(curriculum)}&grade=${encodeURIComponent(grade)}`
        );

        if (!response.ok) {
            throw new Error("Subject fetch failed");
        }

        const data = await response.json();

        subjectList.innerHTML = "";

        if (!data.subjects || data.subjects.length === 0) {
            subjectList.innerHTML = "<li>No subjects found</li>";
            return;
        }

        data.subjects.forEach(subject => {

            subject = subject.replace(/^[0-9]+\.\s*/, "").trim();

            const li = document.createElement("li");
            li.textContent = subject;

            li.style.cursor = "pointer";

            li.addEventListener("click", () => {

                console.log("🔍 Subject clicked:", subject);

                // store subject for later pages
                localStorage.setItem("currentSubject", subject);

                fetchTopics(subject);

            });

            subjectList.appendChild(li);

        });

    } catch (err) {

        console.error("❌ Subject fetch error:", err);

        subjectList.innerHTML = "<li>Failed to load subjects</li>";

    }

});


// ================= FETCH TOPICS =================

async function fetchTopics(subject) {

    const state = localStorage.getItem("state");
    const curriculum = localStorage.getItem("curriculum");
    const grade = localStorage.getItem("grade");

    console.log("📚 Fetch topics:", { subject, state, curriculum, grade });

    const chapterDisplay = document.getElementById("chapter-display");

    if (!chapterDisplay) {
        console.error("❌ chapter-display element missing");
        return;
    }

    chapterDisplay.innerHTML = "<p>Loading topics...</p>";

    try {

        const response = await fetch(
            `/get-topics?state=${encodeURIComponent(state)}&curriculum=${encodeURIComponent(curriculum)}&grade=${encodeURIComponent(grade)}&subject=${encodeURIComponent(subject)}`
        );

        if (!response.ok) {
            throw new Error("Topic fetch failed");
        }

        const data = await response.json();

        console.log("✅ Topics received:", data);

        if (!data.topics || data.topics.length === 0) {
            chapterDisplay.innerHTML = "<p>No topics found.</p>";
            return;
        }

        chapterDisplay.innerHTML =
            `<h3>Topics for ${subject}</h3>
            <ul>
            ${data.topics.map(t => `<li>${t}</li>`).join("")}
            </ul>`;

    } catch (err) {

        console.error("❌ Topic fetch error:", err);

        chapterDisplay.innerHTML =
            "<p style='color:red'>Failed to load subject topics.</p>";

    }

} 