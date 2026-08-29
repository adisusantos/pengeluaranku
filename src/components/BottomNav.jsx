import { Link, useLocation } from "react-router-dom";
import { Home, BarChart3, Settings as SettingsIcon } from "lucide-react";

function BottomNav() {
  const location = useLocation();
  const { pathname } = location;

  const items = [
    { to: "/", label: "Dashboard", icon: Home },
    { to: "/report", label: "Laporan", icon: BarChart3 },
    { to: "/settings", label: "Setting", icon: SettingsIcon },
  ];

  return (
    <nav className="bottom-nav fixed bottom-0 inset-x-0 z-50 bg-theme-primary/95 backdrop-blur border-t border-theme-primary sm:hidden w-full overflow-hidden">
      <ul className="grid grid-cols-3 w-full">
        {items.map(({ to, label, icon: Icon }) => {
          const active = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-xs w-full ${
                  active ? "text-blue-600 dark:text-blue-400" : "text-theme-tertiary hover:text-theme-primary"
                }`}
              >
                <Icon size={20} />
                <span>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default BottomNav;
