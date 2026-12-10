
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import ProfileMenu from "./ProfileMenu";

function MainLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <header className="app-topbar">
          <ProfileMenu />
        </header>

        <Outlet />
      </main>
    </div>
  );
}

export default MainLayout;
