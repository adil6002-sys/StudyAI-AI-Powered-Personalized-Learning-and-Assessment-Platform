
import { useState, useEffect } from "react";

import {
  updateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  reload,
  reauthenticateWithCredential,
  EmailAuthProvider,
  updatePassword,
} from "firebase/auth";

import { useAppContext } from "../context/AppContext";

function Profile() {
  const { user } = useAppContext();

  const [name, setName] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [securityMessage, setSecurityMessage] = useState("");
  const [securityError, setSecurityError] = useState("");
  const [securityLoading, setSecurityLoading] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    setName(user?.displayName || "");
    setEmailVerified(user?.emailVerified || false);
  }, [user]);

  // Edit profile
  const handleEdit = () => {
    setMessage("");
    setError("");
    setEditing(true);
  };

  const handleCancel = () => {
    setName(user?.displayName || "");
    setEditing(false);
    setMessage("");
    setError("");
  };

  const handleSave = async () => {
    if (!user) {
      setError("User is not logged in.");
      return;
    }

    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      await updateProfile(user, {
        displayName: name.trim(),
      });

      setName(name.trim());
      setEditing(false);
      setMessage("Profile updated successfully.");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to update profile.");
    } finally {
      setLoading(false);
    }
  };

  // Email verification
  const handleVerifyEmail = async () => {
    if (!user) return;

    setSecurityLoading(true);
    setSecurityError("");
    setSecurityMessage("");

    try {
      await sendEmailVerification(user);
      setSecurityMessage(
        "Verification email sent. Please check your inbox."
      );
    } catch (err) {
      console.error(err);
      setSecurityError(
        err.message || "Unable to send verification email."
      );
    } finally {
      setSecurityLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    if (!user?.email) return;

    setSecurityLoading(true);
    setSecurityError("");
    setSecurityMessage("");

    try {
      await sendPasswordResetEmail(user.auth, user.email);
      setSecurityMessage(
        "Password reset email sent. Please check your inbox."
      );
    } catch (err) {
      console.error(err);
      setSecurityError(
        err.message || "Unable to send password reset email."
      );
    } finally {
      setSecurityLoading(false);
    }
  };

  const refreshVerificationStatus = async () => {
    if (!user) return;

    try {
      await reload(user);
      setEmailVerified(user.emailVerified);

      setSecurityMessage(
        user.emailVerified
          ? "Your email address is verified."
          : "Your email is not verified yet."
      );

      setSecurityError("");
    } catch (err) {
      setSecurityError(
        err.message || "Unable to refresh status."
      );
    }
  };

  // Change password
  const handleChangePassword = async () => {
    setPasswordError("");
    setPasswordMessage("");

    if (!user || !user.email) {
      setPasswordError("User is not logged in.");
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Please fill in all password fields.");
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError(
        "New password must contain at least 6 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirm password do not match."
      );
      return;
    }

    if (currentPassword === newPassword) {
      setPasswordError(
        "New password must be different from current password."
      );
      return;
    }

    setPasswordLoading(true);

    try {
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword
      );

      await reauthenticateWithCredential(user, credential);
      await updatePassword(user, newPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      setPasswordMessage("Password changed successfully.");
    } catch (err) {
      console.error(err);

      if (
        err.code === "auth/invalid-credential" ||
        err.code === "auth/wrong-password"
      ) {
        setPasswordError("Current password is incorrect.");
      } else if (err.code === "auth/weak-password") {
        setPasswordError(
          "Please choose a stronger password."
        );
      } else if (err.code === "auth/requires-recent-login") {
        setPasswordError(
          "Please log out and log in again before changing your password."
        );
      } else {
        setPasswordError(
          err.message || "Unable to change password."
        );
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  return (
    <div className="profile-page">

      <div className="profile-page-header">
        <h1>My Profile</h1>
        <p>Manage your account and learning preferences.</p>
      </div>

      <div className="profile-page-content">

        {/* Personal Information */}
        <section className="profile-section">
          <h2>Personal Information</h2>
          <p>Manage your personal details and account information.</p>

          {message && (
            <p className="profile-success">{message}</p>
          )}

          {error && (
            <p className="profile-error">{error}</p>
          )}

          <div className="profile-form">

            <label htmlFor="profile-name">Full Name</label>

            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!editing || loading}
            />

            <label htmlFor="profile-email">Email Address</label>

            <input
              id="profile-email"
              type="email"
              value={user?.email || ""}
              disabled
            />

            <div className="profile-actions">
              {!editing ? (
                <button type="button" onClick={handleEdit}>
                  Edit Profile
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={loading}
                  >
                    {loading ? "Saving..." : "Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="profile-cancel"
                    onClick={handleCancel}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>

          </div>
        </section>

        {/* Account Security */}
        <section className="profile-section">
          <h2>Account Security</h2>
          <p>Manage your password and account security.</p>

          <div className="profile-form">

            <label>Email Verification</label>

            <p>
              Status:{" "}
              <strong>
                {emailVerified ? "Verified" : "Not Verified"}
              </strong>
            </p>

            <div className="profile-actions">
              {!emailVerified && (
                <button
                  type="button"
                  onClick={handleVerifyEmail}
                  disabled={securityLoading}
                >
                  {securityLoading ? "Please wait..." : "Verify Email"}
                </button>
              )}

              <button
                type="button"
                className="profile-cancel"
                onClick={refreshVerificationStatus}
                disabled={securityLoading}
              >
                Refresh Status
              </button>
            </div>

            <label>Password Management</label>

            <p>
              Receive a secure password reset link at your registered email
              address.
            </p>

            <div className="profile-actions">
              <button
                type="button"
                onClick={handlePasswordReset}
                disabled={securityLoading}
              >
                {securityLoading
                  ? "Please wait..."
                  : "Send Password Reset Email"}
              </button>
            </div>

            {securityMessage && (
              <p className="profile-success">
                {securityMessage}
              </p>
            )}

            {securityError && (
              <p className="profile-error">
                {securityError}
              </p>
            )}

            <hr />

            <label htmlFor="current-password">
              Current Password
            </label>

            <input
              id="current-password"
              type="password"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={passwordLoading}
            />

            <label htmlFor="new-password">
              New Password
            </label>

            <input
              id="new-password"
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={passwordLoading}
            />

            <label htmlFor="confirm-password">
              Confirm New Password
            </label>

            <input
              id="confirm-password"
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={passwordLoading}
            />

            {passwordMessage && (
              <p className="profile-success">
                {passwordMessage}
              </p>
            )}

            {passwordError && (
              <p className="profile-error">
                {passwordError}
              </p>
            )}

            <div className="profile-actions">
              <button
                type="button"
                onClick={handleChangePassword}
                disabled={passwordLoading}
              >
                {passwordLoading
                  ? "Updating..."
                  : "Change Password"}
              </button>
            </div>

          </div>
        </section>
      </div>
    </div>
  );
}

export default Profile;
