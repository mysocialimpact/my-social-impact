import { HumanIntention } from "../archive/human-intention/artwork";
import s from "./scene.module.css";

export const metadata = {
  title: "Human Intention. AI Amplification.",
  description: "An interactive sculpture drawn from a single thread of light.",
};

export default function Scene() {
  return (
    <div className={s.scene}>
      <HumanIntention standalone />
    </div>
  );
}
