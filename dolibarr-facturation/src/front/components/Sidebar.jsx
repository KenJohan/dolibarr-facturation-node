import {
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  Home,
  Settings,
  Users,
  UserSearch
} from "lucide-react";
import { NavLink } from "react-router-dom";

const sections = [
  {
    label: "Navigation",
    links: [
      { to: "/front", label: "Accueil", icon: Home, end: true },
      { to: "/front/checkout", label: "Paiements", icon: Users },
      { to: "/front/cart", label: "Panier", icon: UserSearch },
      { to: "/admin/remises", label: "Discount rules", icon: CalendarDays },
      { to: "/front/logout", label: "LogOut", icon: CalendarDays },
    ],
  },
  {
    label: "kotrana",
    links: [
      { to: "/front/invoices", label: "factures", icon: Home, end: true },
      { to: "/front/paiements", label: "paiemnts", icon: Home, end: true },
      { to: "/front/paiements-par-plusieurs", label: "paiemnts plu", icon: Home, end: true },
      { to: "/front/les-factures", label: "les factures", icon: Home, end: true },
      { to: "/front/remboursement", label: "remboursements", icon: Home, end: true },
    ],
  },
  // {
  //   label: "Salaires",
  //   links: [
  //     { to: "/create-salary", label: "Créer un salaire", icon: Banknote },
  //     { to: "/salaries/multiple", label: "Salaire multiple", icon: Wallet },
  //     { to: "/salaries/alea", label: "Aléatoire", icon: Shuffle },
  //     { to: "/salaries/generate-payments", label: "Générer paiements", icon: CreditCard },
  //   ],
  // },
  // {
  //   label: "Week-end & Congés",
  //   links: [
  //     { to: "/salaries/salary-week-end", label: "Avec week-end", icon: CalendarCheck },
  //     { to: "/salaries/salary-week-end-ouvrable", label: "Week-end ouvrable", icon: CalendarCheck },
  //     { to: "/salaries/table-alea", label: "Table aléatoire", icon: Table },
  //   ],
  // },
];

export default function Sidebar() {
  return (
    <aside
      className="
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
      "
    >

      {/* Logo */}
      <div className="flex items-center gap-3 mb-6">

        <div className="avatar placeholder">
          <div className="bg-primary text-primary-content rounded-full w-10">
            <BriefcaseBusiness size={22} />
          </div>
        </div>

        <div>
          <h2 className="font-bold">
            Paie & RH
          </h2>

          <span className="badge badge-primary badge-sm">
            FRONT
          </span>
        </div>

      </div>


      {/* Menu */}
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


      {/* Administration */}
      <div className="mt-auto">

        <NavLink
          to="/admin"
          className="btn btn-ghost w-full justify-between"
        >

          <span className="flex items-center gap-2">
            <Settings size={18} />
            Administration
          </span>

          <ChevronRight size={16} />

        </NavLink>

      </div>


    </aside>
  );
}