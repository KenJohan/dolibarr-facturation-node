import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginOrRegister } from "../../back/services/thirdpartyService";
// import { loginOrRegister } from "../services/thirdpartyService";

export default function FrontLoginPage() {

  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    if (!name.trim()) return;

    try {
      setLoading(true);
      setError("");

      const client = await loginOrRegister(name);

      localStorage.setItem(
        "front_client",
        JSON.stringify(client)
      );

      navigate("/front");

    } catch (err) {
      console.error(err);
      setError("Impossible de se connecter.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="hero min-h-screen bg-base-200">

      <div className="card w-96 bg-base-100 shadow-xl">

        <div className="card-body">

          <h1 className="text-3xl font-bold text-center">
            Espace Client
          </h1>

          <p className="text-center text-sm opacity-70">
            Entrez simplement votre nom.
          </p>

          <form
            onSubmit={handleSubmit}
            className="space-y-4 mt-4"
          >

            <input
              className="input input-bordered w-full"
              placeholder="Ex : Rakoto"
              value={name}
              onChange={(e)=>setName(e.target.value)}
            />

            {error && (
              <div className="alert alert-error">
                {error}
              </div>
            )}

            <button
              className={`btn btn-primary w-full ${loading ? "btn-disabled" : ""}`}
            >
              {loading ? "Connexion..." : "Entrer"}
            </button>

          </form>

        </div>

      </div>

    </div>
  );
}