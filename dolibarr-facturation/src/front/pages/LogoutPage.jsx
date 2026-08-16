import { LogOut } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

export default function LogoutPage() {
  const navigate = useNavigate();

  useEffect(() => {
    localStorage.removeItem("front_client");

    const timer = setTimeout(() => {
      navigate("/front/login");
    }, 1500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="hero min-h-screen bg-base-200">
      <div className="card bg-base-100 shadow-xl w-96">
        <div className="card-body items-center text-center">

          <div className="rounded-full bg-error/10 p-4">
            <LogOut className="text-error" size={40} />
          </div>

          <h1 className="text-2xl font-bold mt-4">
            Déconnexion
          </h1>

          <p className="opacity-70">
            Vous avez été déconnecté.
          </p>

          <span className="loading loading-spinner loading-md text-primary mt-2"></span>

        </div>
      </div>
    </div>
  );
}