import Image from "next/image";
import s from "./team-portraits.module.css";

const portraits = [
  {
    name: "Marcus Warry",
    photo: "/brand/marcus-warry.jpg",
    width: 1122,
    height: 1402,
  },
  {
    name: "Dr Chris Arnold",
    photo: "/brand/chris-arnold.webp",
    width: 1122,
    height: 1402,
  },
  {
    name: "Gareth Murphy",
    photo: "/brand/gareth-murphy.webp",
    width: 960,
    height: 1198,
  },
];

export function TeamPortraits({ aboveFold = false }: { aboveFold?: boolean }) {
  return (
    <ul className={s.portraits} aria-label="My Impact Director team">
      {portraits.map(({ name, photo, width, height }) => (
        <li key={name}>
          <Image
            src={photo}
            alt=""
            width={width}
            height={height}
            sizes="(max-width: 760px) 29vw, (max-width: 1700px) 17vw, 280px"
            loading={aboveFold ? "eager" : undefined}
          />
          <span>{name}</span>
        </li>
      ))}
    </ul>
  );
}
