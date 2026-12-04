import { Outlet } from "react-router";
import NavBar from "./NavBar.jsx";

/** Page frame for every screen except Login: navigation bar on top, page below. */
export default function Layout() {
  return (
    <>
      <NavBar />
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
