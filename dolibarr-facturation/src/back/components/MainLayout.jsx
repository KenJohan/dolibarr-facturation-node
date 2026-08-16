import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
// import Topbar from "./Topbar";

export default function MainLayout() {
  return (
    <div className="min-h-screen bg-base-200">

      <Sidebar />

      <div className="ml-64">
        {/* <Topbar /> */}

        <main className="pt-16 p-6">
          <Outlet />
        </main>

      </div>

    </div>
  );
}