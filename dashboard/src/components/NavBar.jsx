import { Link, NavLink } from "react-router";

/** Top navigation. "Overview" and "Log out" stay hidden until T21 and T20 (D17). */
export default function NavBar() {
  return (
    <header className="navbar">
      <nav className="navbar__inner" aria-label="Main">
        <Link to="/traces" className="navbar__brand">
          TRACKllm
        </Link>
        <ul className="navbar__links">
          <li>
            <NavLink to="/traces" className="navbar__link">
              Traces
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}
