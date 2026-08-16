import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function MainLayoutFront() {
  return (
    <div className="min-h-screen bg-base-200">

      {/* Sidebar fixe */}
      <Sidebar />


      {/* Contenu principal */}
      <div className="ml-64 flex flex-col min-h-screen">

        <main className="flex-1 p-6">
          <Outlet />
        </main>


        {/* <Footer /> */}

      </div>

    </div>
  );
}