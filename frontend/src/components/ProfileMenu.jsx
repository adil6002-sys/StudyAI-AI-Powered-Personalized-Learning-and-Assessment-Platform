
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../firebase";
import { useAppContext } from "../context/AppContext";

function ProfileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAppContext();
  const navigate = useNavigate();

  const displayName = user?.displayName || "Student";
  const email = user?.email || "";
  const initial = displayName.charAt(0).toUpperCase();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setIsOpen(false);
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="profile-menu">
      <button
        className="profile-trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Open profile menu"
      >
        <span className="profile-avatar">{initial}</span>
        <span className="profile-trigger-name">{displayName}</span>
        <span className="profile-chevron">⌄</span>
      </button>

      {isOpen && (
        <div className="profile-dropdown">
          <div className="profile-dropdown-info">
            <strong>{displayName}</strong>
            <span>{email}</span>
          </div>

          <div className="profile-dropdown-divider" />

          <Link
            to="/profile"
            className="profile-dropdown-item"
            onClick={() => setIsOpen(false)}
          >
            My Profile
          </Link>

          <button
            className="profile-dropdown-item logout-item"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}

export default ProfileMenu;
