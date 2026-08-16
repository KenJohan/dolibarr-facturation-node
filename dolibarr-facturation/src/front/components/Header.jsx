export default function Header() {
  return (
    <header className="navbar bg-base-100 px-6">

      {/* Logo */}
      <div className="flex-1">
        <span className="font-bold text-lg">
          Mon Site
        </span>
      </div>


      {/* Navigation */}
      <nav className="flex gap-2">

        <a
          href="/"
          className="btn btn-ghost btn-sm"
        >
          Accueil
        </a>

        <a
          href="/about"
          className="btn btn-ghost btn-sm"
        >
          À propos
        </a>

        <a
          href="/contact"
          className="btn btn-ghost btn-sm"
        >
          Contact
        </a>

      </nav>

    </header>
  );
}