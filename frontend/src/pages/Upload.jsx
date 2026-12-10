
import { useState } from "react";
import API from "../utils/api";
import { useAppContext } from "../context/AppContext";

function Upload() {
  const [mode, setMode] = useState("file");
  const [subject, setSubject] = useState("");
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");

  const {
    userId,
    setMaterialId,
    materials,
    setMaterials,
    loading,
    setLoading,
    error,
    setError,
  } = useAppContext();

  async function handleUpload() {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const formData = new FormData();

      formData.append("user_id", userId);
      formData.append("subject", subject);

      if (mode === "file") {
        formData.append("file", file);
      } else {
        formData.append("text", text);
      }

      const response = await API.post(
        "/api/upload-material",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      const result = response.data;

      setMaterialId(result.material_id);
      localStorage.setItem("studyai_material_id", result.material_id);

      setMaterials([
        ...materials,
        {
          id: result.material_id,
          subject,
          filename: result.filename,
          word_count: result.word_count,
          preview: result.preview,
        },
      ]);

      setMessage(
        `Successfully uploaded ${result.filename}! Word count: ${result.word_count}`
      );

      setFile(null);
      setText("");

    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Upload failed. Please check your backend server."
      );
    } finally {
      setLoading(false);
    }
  }

  const canUpload =
    subject.trim() &&
    (mode === "file"
      ? Boolean(file)
      : text.trim().length >= 10);

  return (
    <div className="page-container">
      <h1>Upload Study Material</h1>
      <p>Upload your notes or paste your study content to get started.</p>

      <div className="upload-card">
        <div className="upload-tabs">
          <button onClick={() => setMode("file")}>
            Upload File
          </button>

          <button onClick={() => setMode("text")}>
            Paste Text
          </button>
        </div>

        <label>Subject</label>

        <input
          type="text"
          placeholder="Enter subject name"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />

        {mode === "file" ? (
          <div className="file-upload">
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={(e) => setFile(e.target.files[0] || null)}
            />

            <p>Supported formats: PDF, DOCX and TXT</p>

            {file && <p>Selected: {file.name}</p>}
          </div>
        ) : (
          <textarea
            placeholder="Paste your study notes here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
          />
        )}

        <button
          className="primary-button"
          onClick={handleUpload}
          disabled={!canUpload || loading}
        >
          {loading ? "Uploading..." : "Upload Material"}
        </button>

        {message && (
          <p style={{ color: "green", marginTop: "15px" }}>
            {message}
          </p>
        )}

        {error && (
          <p style={{ color: "red", marginTop: "15px" }}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export default Upload;
