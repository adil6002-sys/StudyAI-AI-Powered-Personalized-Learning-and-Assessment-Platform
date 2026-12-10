
import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import API from "../utils/api";

const AppContext = createContext();

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
const [userId, setUserId] = useState(null);
const [authLoading, setAuthLoading] = useState(true);

  const [materialId, setMaterialId] = useState(null);

  const [materials, setMaterials] = useState([]);

  const [summary, setSummary] = useState("");
  const [flashcards, setFlashcards] = useState([]);
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [progress, setProgress] = useState(null);
  const [weakTopics, setWeakTopics] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load saved flashcard sets
  async function refreshFlashcards() {
    try {
      const response = await API.get("/api/get-flashcards", {
        params: { user_id: userId },
      });

      const savedSets = response.data.flashcard_sets || [];

      setFlashcardSets(savedSets);

      // Restore the most recently saved flashcard set
      if (savedSets.length > 0) {
        const latestSet = [...savedSets].sort(
          (a, b) =>
            new Date(b.created_at || 0) - new Date(a.created_at || 0)
        )[0];

        setFlashcards(latestSet.flashcards || []);
      }
    } catch (err) {
      console.error("Failed to load saved flashcards:", err);
    }
  }

  // Refresh saved materials and performance progress
  async function refreshProgress() {
    try {
      const response = await API.get("/api/get-progress", {
        params: { user_id: userId },
      });

      const savedMaterials = response.data.materials || [];

      setMaterials(savedMaterials);
      setProgress(response.data);
      setWeakTopics(response.data.weak_topics || []);

     const materialStorageKey = `studyai_material_id_${userId}`;
const storedId = localStorage.getItem(materialStorageKey);

      const selectedMaterial =
        savedMaterials.find((item) => item.id === storedId) ||
        savedMaterials[savedMaterials.length - 1];

      if (selectedMaterial) {
        setMaterialId(selectedMaterial.id);
        localStorage.setItem(materialStorageKey, selectedMaterial.id);
      } else {
        setMaterialId(null);
        localStorage.removeItem(materialStorageKey);
      }
    } catch (err) {
      console.error("Failed to load saved progress:", err);
    }
  }

 
// Listen for Firebase authentication changes
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
    setUser(currentUser);
    setUserId(currentUser ? currentUser.uid : null);
    setAuthLoading(false);
  });

  return () => unsubscribe();
}, []);

// Load data only for an authenticated user
useEffect(() => {
  if (userId) {
    refreshProgress();
    refreshFlashcards();
  } else {
    setMaterials([]);
    setProgress(null);
    setWeakTopics([]);
    setFlashcards([]);
    setFlashcardSets([]);
    setMaterialId(null);
  }
}, [userId]);


  const value = {
    user,
    setUser,
    userId,
    setUserId,
    authLoading,
    materialId,
    setMaterialId,
    materials,
    setMaterials,
    summary,
    setSummary,
    flashcards,
    setFlashcards,
    flashcardSets,
    setFlashcardSets,
    quiz,
    setQuiz,
    progress,
    setProgress,
    weakTopics,
    setWeakTopics,
    loading,
    setLoading,
    error,
    setError,
    refreshProgress,
    refreshFlashcards,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  return useContext(AppContext);
}
