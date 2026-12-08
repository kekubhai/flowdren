import Navbar from "../components/landing/Navbar";
import Hero from "../components/landing/Hero";
import KineticStrips from "../components/landing/KineticStrips";
import BentoGrid from "../components/landing/BentoGrid";
import QuorumPlayground from "../components/landing/QuorumPlayground";
import MovingCards from "../components/landing/MovingCards";
import ExecutionPipeline from "../components/landing/ExecutionPipeline";
import "../landing.css";

export default function Landing() {
  return (
    <div className="lumen-root">
      <Navbar />
      <main>
        <Hero />
        <KineticStrips />
        <BentoGrid />
        <QuorumPlayground />
        <MovingCards />
        <ExecutionPipeline />
      </main>
    </div>
  );
}
