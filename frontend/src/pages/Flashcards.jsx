
import { useState } from "react";
import API from "../utils/api";
import { useAppContext } from "../context/AppContext";

function Flashcards() {
  const {
    materialId,
    flashcards,
    setFlashcards,
    loading,
    setLoading,
    error,
    setError,
  } = useAppContext();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownCards, setKnownCards] = useState([]);

  async function generateFlashcards() {
    setLoading(true);
    setError("");

    try {
      const response = await API.post("/api/generate-flashcards", {
        material_id: materialId,
        count: 10,
      });

      const generatedCards = response.data.flashcards || [];

      if (generatedCards.length === 0) {
        throw new Error("No flashcards were generated. Please try again.");
      }

      setFlashcards(generatedCards);
      setCurrentIndex(0);
      setFlipped(false);
      setKnownCards([]);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.message ||
        "Failed to generate flashcards. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const currentCard = flashcards[currentIndex];

  const progress = flashcards.length
    ? Math.round((knownCards.length / flashcards.length) * 100)
    : 0;

  function changeCard(direction) {
    if (!flashcards.length) return;

    setCurrentIndex(
      (prev) =>
        (prev + direction + flashcards.length) % flashcards.length
    );

    setFlipped(false);
  }

  function markKnown() {
    if (!currentCard) return;

    if (!knownCards.includes(currentCard.id)) {
      setKnownCards((previous) => [...previous, currentCard.id]);
    }

    changeCard(1);
  }

  function shuffleCards() {
    if (!flashcards.length) return;

    const shuffled = [...flashcards];

    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    setFlashcards(shuffled);
    setCurrentIndex(0);
    setFlipped(false);
  }

  function restartDeck() {
    setCurrentIndex(0);
    setFlipped(false);
    setKnownCards([]);
  }

  return (
    <div className="page-container">
      <h1>AI Flashcards</h1>
      <p>
        Revise important concepts using interactive question-and-answer cards.
      </p>

      <button
        className="primary-button"
        onClick={generateFlashcards}
        disabled={!materialId || loading}
      >
        {loading ? "Generating..." : "Generate AI Flashcards"}
      </button>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {flashcards.length === 0 ? (
        <div className="empty-state">
          <h3>No flashcards available</h3>
          <p>Upload study material first, then generate your flashcards.</p>
        </div>
      ) : (
        <div className="flashcard-section">
          <h2>Revision Deck</h2>

          <p>
            Card {currentIndex + 1} of {flashcards.length}
          </p>

          <div
            style={{
              background: "#e5e7eb",
              height: "8px",
              borderRadius: "10px",
              overflow: "hidden",
              marginBottom: "15px",
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: "100%",
                background: "#2563eb",
                transition: "width 0.3s ease",
              }}
            />
          </div>

          <p>Learning progress: {progress}%</p>

          <button
            className="flashcard"
            onClick={() => setFlipped(!flipped)}
          >
            <span>{flipped ? "ANSWER" : "QUESTION"}</span>
            <h2>
              {flipped ? currentCard.back : currentCard.front}
            </h2>
            <small>Click to flip</small>
          </button>

          <div className="flashcard-details">
            <p>
              <strong>Topic:</strong>{" "}
              {currentCard.topic || "General"}
            </p>

            <p>
              <strong>Difficulty:</strong>{" "}
              {currentCard.difficulty || "Not specified"}
            </p>
          </div>

          <div className="flashcard-actions">
            <button onClick={() => changeCard(-1)}>
              Previous
            </button>

            <button onClick={() => setFlipped(!flipped)}>
              Flip Card
            </button>

            <button onClick={() => changeCard(1)}>
              Skip
            </button>

            <button
              onClick={markKnown}
              disabled={
                !flipped || knownCards.includes(currentCard.id)
              }
            >
              {knownCards.includes(currentCard.id)
                ? "Already Known"
                : "Mark as Known"}
            </button>
          </div>

          <div className="flashcard-actions">
            <button onClick={shuffleCards}>
              Shuffle Cards
            </button>

            <button onClick={restartDeck}>
              Restart Deck
            </button>
          </div>

          <p>
            Cards known: {knownCards.length} / {flashcards.length}
          </p>
        </div>
      )}
    </div>
  );
}

export default Flashcards;
