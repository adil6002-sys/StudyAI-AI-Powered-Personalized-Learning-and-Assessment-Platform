
import { useState } from "react";
import API from "../utils/api";
import { useAppContext } from "../context/AppContext";

function Schedule() {
  const { materialId, weakTopics } = useAppContext();

  const [examDate, setExamDate] = useState("");
  const [schedule, setSchedule] = useState([]);
  const [completedTasks, setCompletedTasks] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function generateSchedule() {
    if (!materialId) {
      setError("Please upload study material first.");
      return;
    }

    setLoading(true);
    setError("");
    setSchedule([]);
    setCompletedTasks({});

    try {
      const response = await API.post("/api/get-schedule", {
        material_id: materialId,
        exam_date: examDate || null,
        weak_topics: weakTopics || [],
      });

      const generatedSchedule = response.data.schedule || [];

      if (generatedSchedule.length !== 7) {
        throw new Error(
          "The AI could not generate a complete 7-day schedule. Please try again."
        );
      }

      setSchedule(generatedSchedule);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Failed to generate your study schedule."
      );
    } finally {
      setLoading(false);
    }
  }

  function toggleTask(taskId) {
    setCompletedTasks((previous) => ({
      ...previous,
      [taskId]: !previous[taskId],
    }));
  }

  // Export schedule as CSV
  function exportCSV() {
    const rows = [
      [
        "Day",
        "Day Name",
        "Focus Topic",
        "Daily Goal",
        "Time Slot",
        "Activity Type",
        "Priority",
        "Task Description",
        "Completed",
        "Study Tip",
      ],
    ];

    schedule.forEach((day, dayIndex) => {
      day.tasks.forEach((task, taskIndex) => {
        const taskId = `${dayIndex}-${taskIndex}`;

        rows.push([
          day.day,
          day.day_name,
          day.focus_topic,
          day.daily_goal,
          task.time_slot,
          task.activity_type,
          task.priority,
          task.description,
          completedTasks[taskId] ? "Yes" : "No",
          day.tip,
        ]);
      });
    });

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "StudyAI_7_Day_Study_Schedule.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  // Export schedule as PDF using browser print
  function exportPDF() {
    window.print();
  }

  const totalTasks = schedule.reduce(
    (total, day) => total + (day.tasks?.length || 0),
    0
  );

  const completedCount = Object.values(completedTasks).filter(
    Boolean
  ).length;

  return (
    <div className="page-container">
      <h1>Study Schedule</h1>
      <p>
        Create an adaptive 7-day study plan based on your learning progress.
      </p>

      <div className="schedule-card schedule-generator">
        <h2>Generate Your Study Plan</h2>

        <label htmlFor="examDate">Exam Date (Optional)</label>

        <input
          id="examDate"
          type="date"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
        />

        <button
          className="primary-button"
          onClick={generateSchedule}
          disabled={!materialId || loading}
        >
          {loading ? "Generating Schedule..." : "Generate 7-Day Schedule"}
        </button>

        {!materialId && (
          <p>Please upload study material before generating a schedule.</p>
        )}

        {error && <p style={{ color: "red" }}>{error}</p>}
      </div>

      {schedule.length > 0 ? (
        <div className="schedule-results schedule-export-area">
          <h2>Your 7-Day Study Plan</h2>

          <p>
            Tasks completed: {completedCount} / {totalTasks}
          </p>

          <div className="schedule-export-actions">
            <button
              className="primary-button"
              onClick={exportPDF}
            >
              Export PDF
            </button>

            <button
              className="primary-button"
              onClick={exportCSV}
            >
              Export CSV
            </button>
          </div>

          {schedule.map((day, dayIndex) => (
            <div className="schedule-card" key={dayIndex}>
              <h2>
                Day {day.day}: {day.day_name}
              </h2>

              <p>
                <strong>Focus Topic:</strong> {day.focus_topic}
              </p>

              <p>
                <strong>Daily Goal:</strong> {day.daily_goal}
              </p>

              <h3>Daily Tasks</h3>

              {day.tasks.map((task, taskIndex) => {
                const taskId = `${dayIndex}-${taskIndex}`;

                return (
                  <div className="schedule-task" key={taskId}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!completedTasks[taskId]}
                        onChange={() => toggleTask(taskId)}
                      />

                      <strong>{task.time_slot}</strong>
                      {" — "}
                      {task.description}
                    </label>

                    <p>
                      Activity: {task.activity_type} | Priority:{" "}
                      {task.priority}
                    </p>
                  </div>
                );
              })}

              <p>
                <strong>Study Tip:</strong> {day.tip}
              </p>
            </div>
          ))}
        </div>
      ) : (
        !loading && (
          <div className="empty-state">
            <h3>Your schedule will appear here</h3>
            <p>
              Upload study materials and generate your personalized study plan.
            </p>
          </div>
        )
      )}
    </div>
  );
}

export default Schedule;
