import Image from "next/image";
import s from "./score.module.css";

// Publisher marks from their sites, plus National Trust and Royal Society marks from Wikimedia.
const marks: Record<string, string> = {
  wwf: "wwf.svg",
  migrateful: "migrateful.svg",
  "national-trust": "national-trust.svg",
  "royal-society": "royal-society.png",
  breadwinners: "breadwinners.webp",
  macmillan: "macmillan.svg",
  tutors: "tutors.png",
  nuffield: "nuffield.svg",
};

export function Brand({ id, name }: { id: string; name: string }) {
  return marks[id] ? (
    <span className={s.mark} data-brand={id}>
      <Image
        src={"/brands/" + marks[id]}
        width={120}
        height={46}
        alt={name}
        unoptimized
      />
    </span>
  ) : (
    <strong>{name}</strong>
  );
}

export function Score({ value }: { value: number }) {
  return (
    <span className={s.score}>
      <b>
        {Number(value.toFixed(2))}
        <small> / 100</small>
      </b>
      <meter
        min="0"
        max="100"
        value={value}
        aria-label="Social Impact Excellence score"
      />
    </span>
  );
}
