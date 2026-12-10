
import { useState } from "react";
import API from "../utils/api";
import { useAppContext } from "../context/AppContext";

function Quiz() {
  const {
    materialId,
    quiz,
    setQuiz,
    setWeakTopics,
    refreshProgress,
    loading,
    setLoading,
    error,
    setError,
  } = useAppContext();

  const [quizType, setQuizType] = useState("mcq");
  const [count, setCount] = useState(10);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  async function generateQuiz() {
    setLoading(true);
    setError("");
    setResult(null);
    setAnswers({});

    try {
      const response = await API.post("/api/generate-quiz", {
        material_id: materialId,
        quiz_type: quizType,
        count: Number(count),
      });

      setQuiz({
        quiz_id: response.data.quiz_id,
        questions: response.data.questions,
        quiz_type: quizType,
      });
    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to generate quiz."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleAnswer(questionId, answer) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  }

  async function submitQuiz() {
    setLoading(true);
    setError("");

    try {
      const response = await API.post("/api/submit-quiz", {
        quiz_id: quiz.quiz_id,
        answers,
      });

      setResult(response.data);
      setWeakTopics(response.data.weak_topics || []);

      // Refresh dashboard progress after successful submission
      await refreshProgress();

    } catch (err) {
      setError(
        err.response?.data?.error || "Failed to submit quiz."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container">
      <h1>AI Quiz</h1>
      <p>Test your knowledge with AI-generated questions.</p>

      <div className="quiz-card">
        <h2>Generate a Quiz</h2>

        <label>Question Type</label>
        <select
          value={quizType}
          onChange={(e) => setQuizType(e.target.value)}
          disabled={loading || Boolean(result)}
        >
          <option value="mcq">Multiple Choice</option>
          <option value="true_false">True / False</option>
          <option value="short_answer">Short Answer</option>
        </select>

        <label>Number of Questions</label>
        <input
          type="number"
          min="1"
          max="30"
          value={count}
          onChange={(e) => setCount(e.target.value)}
          disabled={loading || Boolean(result)}
        />

        <button
          className="primary-button"
          onClick={generateQuiz}
          disabled={
            !materialId ||
            loading ||
            !count ||
            count < 1 ||
            count > 30
          }
        >
          {loading ? "Please wait..." : "Generate Quiz"}
        </button>
      </div>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {quiz?.questions?.length > 0 && (
        <div className="quiz-card">
          <h2>Your Quiz</h2>

          {quiz.questions.map((question, index) => {
            const questionId = String(question.id ?? index);

            return (
              <div className="quiz-question" key={questionId}>
                <h3>
                  {index + 1}. {question.question}
                </h3>

                {quiz.quiz_type === "mcq" &&
                  (question.options || []).map((option) => (
                    <label className="quiz-option" key={option}>
                      <input
                        type="radio"
                        name={questionId}
                        value={option}
                        checked={answers[questionId] === option}
                        disabled={Boolean(result) || loading}
                        onChange={() =>
                          handleAnswer(questionId, option)
                        }
                      />
                      {option}
                    </label>
                  ))}

                {quiz.quiz_type === "true_false" &&
                  ["True", "False"].map((option) => (
                    <label className="quiz-option" key={option}>
                      <input
                        type="radio"
                        name={questionId}
                        value={option}
                        checked={answers[questionId] === option}
                        disabled={Boolean(result) || loading}
                        onChange={() =>
                          handleAnswer(questionId, option)
                        }
                      />
                      {option}
                    </label>
                  ))}

                {quiz.quiz_type === "short_answer" && (
                  <textarea
                    rows={3}
                    placeholder="Write your answer..."
                    value={answers[questionId] || ""}
                    disabled={Boolean(result) || loading}
                    onChange={(e) =>
                      handleAnswer(questionId, e.target.value)
                    }
                  />
                )}

                {result && (
                  <div className="quiz-explanation">
                    <p>
                      Your answer:{" "}
                      {result.results[index]?.your_answer ||
                        "Not answered"}
                    </p>

                    <p>
                      Correct answer:{" "}
                      {result.results[index]?.correct_answer}
                    </p>

                    <p>
                      {result.results[index]?.is_correct
                        ? "Correct!"
                        : "Incorrect"}
                    </p>

                    <p>
                      {result.results[index]?.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {!result && (
            <button
              className="primary-button"
              onClick={submitQuiz}
              disabled={
                loading ||
                quiz.questions.some(
                  (question, index) =>
                    !answers[
                      String(question.id ?? index)
                    ]?.trim()
                )
              }
            >
              {loading ? "Evaluating..." : "Submit Quiz"}
            </button>
          )}

          {result && (
            <div className="quiz-result">
              <h2>Quiz Results</h2>
              <h1>{result.score}%</h1>

              <p>
                Correct answers: {result.correct_count} /{" "}
                {result.total_questions}
              </p>

              <h3>Topics to Improve</h3>

              {result.weak_topics.length > 0 ? (
                result.weak_topics.map((topic) => (
                  <p key={topic}>{topic}</p>
                ))
              ) : (
                <p>Excellent! No weak topics detected.</p>
              )}

              <button
                className="primary-button"
                onClick={generateQuiz}
                disabled={loading}
              >
                Generate Another Quiz
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Quiz;
