import {
  BadgeDollarSign,
  LayoutDashboard,
  RotateCcw,
  Upload,
  UserCircle,
  Users
} from "lucide-react";
import { NavLink } from "react-router-dom";

const sections = [
  {
    label: "Principal",
    links: [
      { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/admin/users", label: "Utilisateurs", icon: Users },
    ],
  },
  {
    label: "Outils",
    links: [
      { to: "/admin/import", label: "Import ", icon: Upload },
      { to: "/admin/remises", label: "Remises", icon: BadgeDollarSign   },
      { to: "/admin/reset", label: "Réinitialiser", icon: RotateCcw },
    ],
  },
];

export default function Sidebar() {
  return (
    <aside className="
      fixed
      top-0
      left-0
      w-64
      h-screen
      bg-base-100
      p-4
      flex
      flex-col
      z-50
    ">

      {/* Logo */}
      <div className="mb-6">
        <h2 className="font-bold text-lg">
          Back-Office
        </h2>

        <span className="badge badge-secondary badge-sm">
          ADMIN
        </span>
      </div>


      {/* Navigation */}
      <ul className="menu w-full gap-2 flex-1">

        {sections.map((section) => (
          <li key={section.label}>

            <h3 className="menu-title">
              {section.label}
            </h3>

            {section.links.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  isActive
                    ? "active bg-primary text-primary-content"
                    : ""
                }
              >
                <Icon size={18} />
                {label}
              </NavLink>
            ))}

          </li>
        ))}

      </ul>


      {/* User */}
      <div className="mt-auto">

        <div className="card bg-base-200">

          <div className="card-body p-3 flex-row items-center gap-3">

            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-10">
                <UserCircle size={24} />
              </div>
            </div>

            <div>
              <p className="font-semibold text-sm">
                Administrateur
              </p>

              <p className="text-xs opacity-60">
                Connecté
              </p>


              
            </div>

            <div><p><NavLink to={"/"}> front </NavLink></p></div>

          </div>

        </div>

      </div>

    </aside>
  );
}