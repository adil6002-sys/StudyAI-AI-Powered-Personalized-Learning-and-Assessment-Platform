
import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";

import { useAppContext } from "./context/AppContext";

import MainLayout from "./components/MainLayout";

import Home from "./pages/Home";
import Upload from "./pages/Upload";
import Summary from "./pages/Summary";
import Flashcards from "./pages/Flashcards";
import Quiz from "./pages/Quiz";
import Schedule from "./pages/Schedule";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";

import Login from "./pages/Login";
import Signup from "./pages/signup";

function ProtectedRoute({ children }) {
  const { user, authLoading } = useAppContext();

  if (authLoading) {
    return <p>Loading StudyAI...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

function PublicRoute({ children }) {
  const { user, authLoading } = useAppContext();

  if (authLoading) {
    return <p>Loading StudyAI...</p>;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      <Route
        path="/signup"
        element={
          <PublicRoute>
            <Signup />
          </PublicRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Home />} />
        <Route path="/upload" element={<Upload />} />
        <Route path="/summary" element={<Summary />} />
        <Route path="/flashcards" element={<Flashcards />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/schedule" element={<Schedule />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
