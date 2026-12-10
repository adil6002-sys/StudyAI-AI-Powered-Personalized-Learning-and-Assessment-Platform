import { Link } from "react-router-dom";

function Home() {
  const features = [
    { title: "Upload Materials", description: "Upload PDF, DOCX or TXT study materials.", path: "/upload" },
    { title: "AI Summary", description: "Generate structured summaries for quick revision.", path: "/summary" },
    { title: "Flashcards", description: "Learn concepts using interactive flashcards.", path: "/flashcards" },
    { title: "Quiz", description: "Test your knowledge with AI-generated quizzes.", path: "/quiz" },
    { title: "Study Schedule", description: "Create a personalized 7-day study plan.", path: "/schedule" },
    { title: "Dashboard", description: "Track your progress and performance.", path: "/dashboard" },
  ];

  return (
    <div className="home-page">
      <section className="hero-section">
        <h1>Study Smarter, Not Harder</h1>
        <p>
          Transform your study materials into summaries, flashcards,
          quizzes and personalized study plans with AI.
        </p>
        <Link to="/upload" className="primary-button">
          Get Started
        </Link>
      </section>

      <section className="features-section">
        <h2>Explore StudyAI</h2>

        <div className="features-grid">
          {features.map((feature) => (
            <Link
              to={feature.path}
              className="feature-card"
              key={feature.path}
            >
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;