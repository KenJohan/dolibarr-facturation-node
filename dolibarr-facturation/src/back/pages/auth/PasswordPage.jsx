import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../services/auth";

export default function PasswordPage() {
  const [code, setCode] = useState("123456");


  
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (login(code)) {
      navigate("/admin");
    } else {
      setError("Code incorrect");
    }
  };

  return (
    <div className="min-h-screen flex justify-center items-center">
      <form
        onSubmit={handleSubmit}
        className="w-96 shadow-lg p-8 rounded-xl bg-white"
      >
        <h2 className="text-2xl font-bold mb-6 text-center">
          Accès Backoffice
        </h2>

        <input
            type="password"
            placeholder="Entrer le code"
            className="input input-bordered w-full"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoFocus
            />

        {error && (
          <p className="text-red-500 mt-2">
            {error}
          </p>
        )}

        <button
          className="btn btn-primary w-full mt-5"
        >
          Entrer
        </button>
      </form>
    </div>
  );
}