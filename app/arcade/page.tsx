import type { Metadata } from "next";
import { ArcadeBoard } from "@/components/edukids/arcade/arcade-board";
import { LandingFooter, LandingHeader, LandingLayout } from "@/components/landing/landing-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Arcade | EDUKIDS",
  description: "Galería de juegos MakeCode Arcade hechos por estudiantes de EDUKIDS.",
};

export default function ArcadePage() {
  return (
    <LandingLayout pageClass="landing-page--arcade">
      <LandingHeader current="arcade" />
      <main id="main-content">
        <ArcadeBoard />
      </main>
      <LandingFooter />
    </LandingLayout>
  );
}
