import { API_BASE_URL } from "./config.js";

document.addEventListener("DOMContentLoaded", function () {
    const apiURL = `${API_BASE_URL}/student/result/`;
    console.log(apiURL)
    const studentName = document.getElementById("studentName");
    const studentId = document.getElementById("studentId");
    const studentBatch = document.getElementById("studentBatch");
    const studentMode = document.getElementById("studentMode");

    const resultTableBody = document.getElementById("resultTableBody");
    const noResultsMessage = document.getElementById("noResultsMessage");

    const summaryCard = document.getElementById("summaryCard");
    const summaryTotalMarks = document.getElementById("summaryTotalMarks");
    const summaryObtained = document.getElementById("summaryObtained");
    const summaryPercentage = document.getElementById("summaryPercentage");
    const summaryStatus = document.getElementById("summaryStatus");

    // Fetch Exam Type Name
    async function getExamTypeName(id) {
        try {
            const res = await fetch(`${API_BASE_URL}/exam-type/${id}/`);
            const data = await res.json();
            return data.name || "Unknown";
        } catch {
            return "Unknown";
        }
    }

    fetch(apiURL)
        .then(response => response.json())
        .then(async (data) => {
            if (!data || (Array.isArray(data) && data.length === 0)) {
                noResultsMessage.style.display = "block";
                return;
            }

            const results = Array.isArray(data) ? data : [data];

            const student = results[0].student;

            studentName.innerHTML = `<strong>Name:</strong> ${student.user.first_name} ${student.user.last_name}`;
            studentId.innerHTML = `<strong>Student ID:</strong> ${student.admission_number}`;
            studentBatch.innerHTML = `<strong>Batch:</strong> ${student.batch.name}`;
            studentMode.innerHTML = `<strong>Mode:</strong> ${results[0].exam_mode}`;


            resultTableBody.innerHTML = "";

            let totalMarksSum = 0;
            let obtainedSum = 0;

            for (let i = 0; i < results.length; i++) {
                const res = results[i];
                console.log(res)
                totalMarksSum += res.total_marks;
                obtainedSum += res.marks_obtained;
                const combinedMarks = `${res.marks_obtained}/${res.total_marks}`;

                const row = `
                    <tr>
                        <td>${i + 1}</td>
                        <td>${res.exam_type.name}</td>
                        <td>${combinedMarks}</td>
                        <td>${res.grade}</td>
                        <td>${res.is_pass ? "Pass" : "Fail"}</td>
                        <td>${res.remarks ? res.remarks : "-"}</td>
                    </tr>
                `;

                resultTableBody.innerHTML += row;
            }

            // Summary
            const percentage = ((obtainedSum / totalMarksSum) * 100).toFixed(2);

            summaryTotalMarks.innerHTML = `<strong>Total Marks:</strong> ${totalMarksSum}`;
            summaryObtained.innerHTML = `<strong>Marks Obtained:</strong> ${obtainedSum}`;
            summaryPercentage.innerHTML = `<strong>Percentage:</strong> ${percentage}%`;
            summaryStatus.innerHTML = percentage >= 40 ? "Status: Pass" : "Status: Fail";
            summaryCard.style.display = "block";
        })
        .catch(error => {
            console.error("Error loading results:", error);
            noResultsMessage.style.display = "block";
        });
});
