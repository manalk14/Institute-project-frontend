async function loadTotalCourseChart() {
    const response = await fetch(`${API_BASE_URL}/reports/total-courses/`);
    const data = await response.json();

    // Gauge Chart (shows total as a metric)
    new Chart(document.getElementById("totalCourseChart"), {
        type: "doughnut",
        data: {
            labels: ["Courses", "Remaining"],
            datasets: [{
                data: [data.total_courses, 10 - data.total_courses], // Assuming max 10 courses
                backgroundColor: ["#4CAF50", "#E0E0E0"],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: "bottom"
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.label + ": " + context.parsed;
                        }
                    }
                }
            }
        }
    });
}

// Or use a simple metric card instead
function loadTotalCourseMetric() {
    fetch(`${API_BASE_URL}/reports/total-courses/`)
        .then(response => response.json())
        .then(data => {
            document.getElementById("totalCourseMetric").innerHTML = `
                <div style="text-align: center; padding: 20px; background: #f5f5f5; border-radius: 8px;">
                    <h3 style="color: #666; margin: 0;">Total Courses</h3>
                    <p style="font-size: 48px; color: #4CAF50; font-weight: bold; margin: 10px 0;">
                        ${data.total_courses}
                    </p>
                </div>
            `;
        });
}


// async function loadCourseChart() {
//     const response = await fetch(`${API_BASE_URL}/reports/course-students/");
//     const data = await response.json();

//     new Chart(document.getElementById("courseChart"), {
//         type: "bar",
//         data: {
//             labels: data.labels,
//             datasets: [{
//                 label: "Students",
//                 data: data.values,
//                 borderWidth: 1
//             }]
//         }
//     });
// }
// async function loadBatchChart() {
//     const response = await fetch(`${API_BASE_URL}/reports/batch-students/");
//     const data = await response.json();

//     new Chart(document.getElementById("batchChart"), {
//         type: "pie",
//         data: {
//             labels: data.labels,
//             datasets: [{
//                 label: "Students",
//                 data: data.values
//             }]
//         }
//     });
// }

// async function loadExamPerformance(examId) {
//     const response = await fetch(`http://127.0.0.1:5000/reports/exam-performance/${examId}/`);
//     const data = await response.json();

//     new Chart(document.getElementById("examChart"), {
//         type: "line",
//         data: {
//             labels: data.labels,
//             datasets: [{
//                 label: "Score",
//                 data: data.scores,
//                 borderWidth: 2
//             }]
//         }
//     });
// }

// Call on page load
loadTotalCourseChart();
loadCourseChart();
loadBatchChart();
loadExamPerformance(1);  // example exam_id
