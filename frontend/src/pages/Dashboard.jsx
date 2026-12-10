
import { useAppContext } from "../context/AppContext";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line, Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function Dashboard() {
  const { materials, progress, flashcardSets } = useAppContext();

  const quizHistory = [...(progress?.quiz_history || [])].sort(
    (a, b) =>
      new Date(a.created_at || 0) - new Date(b.created_at || 0)
  );

  const recentQuizzes = [...quizHistory].reverse().slice(0, 5);

  const flashcardCount = flashcardSets.reduce(
    (total, set) => total + (set.flashcards?.length || 0),
    0
  );

  // Collect individual answers from quiz history
  const allAnswers = quizHistory.flatMap(
    (quiz) => quiz.results || []
  );

  // Calculate topic-wise performance
  const topicStats = {};

  allAnswers.forEach((answer) => {
    const topic = answer.topic;

    if (!topic) return;

    if (!topicStats[topic]) {
      topicStats[topic] = {
        correct: 0,
        incorrect: 0,
      };
    }

    if (answer.is_correct) {
      topicStats[topic].correct += 1;
    } else {
      topicStats[topic].incorrect += 1;
    }
  });

  const topicProgress = Object.entries(topicStats)
    .map(([topic, stats]) => {
      const total = stats.correct + stats.incorrect;

      return {
        topic,
        correct: stats.correct,
        incorrect: stats.incorrect,
        total,
        accuracy: total
          ? Math.round((stats.correct / total) * 100)
          : 0,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  // Overall correct and incorrect answer counts
  const correctAnswers = allAnswers.filter(
    (answer) => answer.is_correct
  ).length;

  const incorrectAnswers = allAnswers.filter(
    (answer) => !answer.is_correct
  ).length;

  function formatDate(date) {
    if (!date) return "Date unavailable";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const labels = quizHistory.map(
    (_, index) => `Quiz ${index + 1}`
  );

  // Line chart
  const performanceData = {
    labels,
    datasets: [
      {
        label: "Quiz Score (%)",
        data: quizHistory.map(
          (item) => Number(item.score) || 0
        ),
        borderColor: "#635bdb",
        backgroundColor: "rgba(99, 91, 219, 0.12)",
        fill: true,
        tension: 0.4,
        pointRadius: 5,
        pointBackgroundColor: "#635bdb",
      },
    ],
  };

  // Bar chart
  const barData = {
    labels,
    datasets: [
      {
        label: "Score (%)",
        data: quizHistory.map(
          (item) => Number(item.score) || 0
        ),
        backgroundColor: "#8179ed",
        borderRadius: 7,
      },
    ],
  };

  // Doughnut chart
  const doughnutData = {
    labels: ["Correct Answers", "Incorrect Answers"],
    datasets: [
      {
        data: [correctAnswers, incorrectAnswers],
        backgroundColor: ["#635bdb", "#f08a8a"],
        borderWidth: 2,
        borderColor: "#ffffff",
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top",
      },
    },
  };

  const scoreChartOptions = {
    ...chartOptions,
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: (value) => `${value}%`,
        },
      },
    },
  };

  return (
    <div className="page-container">
      <h1>Performance Dashboard</h1>
      <p>Track your learning progress and study performance.</p>

      {/* Dashboard Statistics */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>Materials Uploaded</h3>
          <h2>{materials.length}</h2>
        </div>

        <div className="stat-card">
          <h3>Quizzes Taken</h3>
          <h2>{progress?.quizzes_taken ?? 0}</h2>
        </div>

        <div className="stat-card">
          <h3>Average Score</h3>
          <h2>{progress?.average_score ?? 0}%</h2>
        </div>

        <div className="stat-card">
          <h3>Flashcards</h3>
          <h2>{flashcardCount}</h2>
        </div>
      </div>

      {/* Performance Line Chart */}
      <div className="dashboard-section">
        <h2>Performance Overview</h2>
        <p>Your quiz score history.</p>

        {quizHistory.length > 0 ? (
          <div className="dashboard-chart">
            <Line
              data={performanceData}
              options={scoreChartOptions}
            />
          </div>
        ) : (
          <p>Complete a quiz to see your performance chart.</p>
        )}
      </div>

      {/* Quiz Score Bar Chart */}
      <div className="dashboard-section">
        <h2>Quiz Score Analysis</h2>
        <p>Compare your scores across quizzes.</p>

        {quizHistory.length > 0 ? (
          <div className="dashboard-chart">
            <Bar data={barData} options={scoreChartOptions} />
          </div>
        ) : (
          <p>Quiz score analysis will appear here.</p>
        )}
      </div>

      {/* Overall Performance Doughnut Chart */}
      <div className="dashboard-section">
        <h2>Overall Performance</h2>
        <p>Correct and incorrect answers across your quizzes.</p>

        {allAnswers.length > 0 ? (
          <div className="dashboard-doughnut">
            <Doughnut
              data={doughnutData}
              options={chartOptions}
            />
          </div>
        ) : (
          <p>Answer a quiz to view your performance analysis.</p>
        )}
      </div>

      {/* Weak Topic Progress Indicators */}
      <div className="dashboard-section">
        <h2>Weak Topic Analysis</h2>
        <p>Topic-wise accuracy based on your quiz answers.</p>

        {topicProgress.length > 0 ? (
          <div className="weak-topic-list">
            {topicProgress.map((item) => (
              <div className="weak-topic-item" key={item.topic}>
                <div>
                  <strong>{item.topic}</strong>
                  <span>
                    {item.correct} / {item.total} correct
                  </span>
                </div>

                <div className="topic-progress-track">
                  <div
                    className="topic-progress-fill"
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>

                <strong>{item.accuracy}% accuracy</strong>
              </div>
            ))}
          </div>
        ) : (
          <p>
            Topic-wise progress will appear after completing a
            quiz with topic-labelled answers.
          </p>
        )}
      </div>

      {/* Recent Quiz History */}
      <div className="dashboard-section">
        <h2>Recent Quiz History</h2>

        {recentQuizzes.length > 0 ? (
          <div>
            {recentQuizzes.map((item, index) => (
              <div
                className="quiz-history-item"
                key={item.id || index}
              >
                <div>
                  <strong>
                    Quiz {quizHistory.length - index}
                  </strong>
                  <p>{formatDate(item.created_at)}</p>
                  <small>
                    {item.correct_count} / {item.total_questions} correct
                  </small>
                </div>

                <strong>{item.score}%</strong>
              </div>
            ))}
          </div>
        ) : (
          <p>No quiz history available yet.</p>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
