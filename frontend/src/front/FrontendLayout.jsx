import { Outlet } from "react-router-dom";
import { Header } from "../front/components/Header";
import { Footer } from "../front/components/Footer";

export function FrontendLayout() {
  return (
    <>
      <Header />
      <main style={{ minHeight: "60vh" }}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}