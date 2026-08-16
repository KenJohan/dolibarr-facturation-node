export default function Footer() {
  return (
    <footer className="footer bg-base-100 p-4 items-center justify-between">

      <span className="text-sm opacity-70">
        © {new Date().getFullYear()} Paie &amp; RH — Tous droits réservés.
      </span>

      <span className="badge badge-primary badge-sm">
        v1.0.0
      </span>

    </footer>
  );
}