
import ReactMarkdown from "react-markdown";
import API from "../utils/api";
import { useAppContext } from "../context/AppContext";

function Summary() {
  const {
    materialId,
    summary,
    setSummary,
    loading,
    setLoading,
    error,
    setError,
  } = useAppContext();

  async function generateSummary() {
    setLoading(true);
    setError("");

    try {
      const response = await API.post("/api/generate-summary", {
        material_id: materialId,
      });

      setSummary(response.data.summary);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Failed to generate summary. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-container">
      <h1>AI Study Summary</h1>
      <p>Generate clear, structured summaries from your study materials.</p>

      <div className="summary-card">
        <button
          className="primary-button"
          onClick={generateSummary}
          disabled={!materialId || loading}
        >
          {loading ? "Generating..." : "Generate AI Summary"}
        </button>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <div className="summary-content">
          {summary ? (
            <ReactMarkdown>{summary}</ReactMarkdown>
          ) : (
            <div className="empty-state">
              <h3>No summary generated yet</h3>
              <p>Upload study material first, then generate your summary.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Summary;
