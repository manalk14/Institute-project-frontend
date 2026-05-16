import { API_BASE_URL } from "./config.js";

// API URL
const RESULT_API = `${API_BASE_URL}/student/results/online/`;

// DOM Elements
const studentName = document.getElementById("studentName");
const studentId = document.getElementById("studentId");
const studentBatch = document.getElementById("studentBatch");
const studentMode = document.getElementById("studentMode");

const resultTableBody = document.getElementById("resultTableBody");

function clearStudentInfo() {
    studentName.innerHTML = "<strong>Name:</strong> -";
    studentId.innerHTML = "<strong>Student ID:</strong> -";
    studentBatch.innerHTML = "<strong>Batch:</strong> -";
    studentMode.innerHTML = "<strong>Mode:</strong> -";

}

async function loadResults() {
    try {
        const response = await fetch(RESULT_API);
        const results = await response.json();

        if (!Array.isArray(results) || results.length === 0) {
            clearStudentInfo();
            resultTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center">No results found</td>
                </tr>
            `;
            return;
        }
        
        // Extract student info from first item
        const first = results[0].student;

        console.log(results)

        studentName.innerHTML = `<strong>Name:</strong> ${first.user.first_name} ${first.user.last_name}`;
        studentId.innerHTML = `<strong>Student ID:</strong> ${first.id}`;
        studentBatch.innerHTML = `<strong>Batch:</strong> ${first.batch.name}`;
        studentMode.innerHTML = `<strong>Mode:</strong> ${results[0].exam_mode}`;


        // Populate table
        resultTableBody.innerHTML = "";

        results.forEach((result, index) => {
            const tr = document.createElement("tr");

            tr.innerHTML = `
                <td>${index + 1}</td>
                <td>${result.exam_type.name}</td>
                <td>${result.marks_obtained} / ${result.total_marks}</td>
                <td>${result.grade}</td>
                <td>${result.is_pass ? "Pass" : "Fail"}</td>
                <td>${result.remarks || "-"}</td>
            `;

            resultTableBody.appendChild(tr);
        });

    } catch (error) {
        console.error("Error loading results:", error);
        clearStudentInfo();
        resultTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">Error loading results</td>
            </tr>
        `;
    }
}

document.addEventListener("DOMContentLoaded", loadResults);
