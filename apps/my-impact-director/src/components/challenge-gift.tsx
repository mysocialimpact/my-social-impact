import { useId } from "react";
import s from "./challenge-gift.module.css";

export function Snow() {
  return (
    <span className={s.snow} aria-hidden>
      {Array.from({ length: 54 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 67) % 101) + "%",
            top: ((i * 29) % 99) + "%",
            animationDelay: -i * 0.73 + "s",
            animationDuration: 6 + (i % 7) + "s",
            fontSize: 12 + (i % 4) * 6,
          }}
        >
          {i % 8 === 0 ? "✧" : i % 5 === 0 ? "✦" : "·"}
        </i>
      ))}
    </span>
  );
}

export function Gift({
  state,
}: {
  state: "idle" | "wrap" | "waiting" | "open" | "revealed";
}) {
  const id = useId().replaceAll(":", "");
  const paint = (k: string) => "url(#" + id + k + ")";
  return (
    <svg
      className={s.present}
      data-gift={state}
      viewBox="0 0 360 298"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id + "box"} x2="1" y2=".6">
          <stop stopColor="#ff9c53" />
          <stop offset=".48" stopColor="#ff531c" />
          <stop offset="1" stopColor="#ee300d" />
        </linearGradient>
        <linearGradient id={id + "edge"} x2="1" y2=".35">
          <stop stopColor="#ac1909" />
          <stop offset="1" stopColor="#fc4714" />
        </linearGradient>
        <linearGradient className={s.gold} id={id + "gold"}>
          <stop stopColor="#ffad17" />
          <stop offset=".28" stopColor="#fff1aa" />
          <stop offset=".54" stopColor="#ffd650" />
          <stop offset="1" stopColor="#ed8502" />
        </linearGradient>
        <pattern
          id={id + "paper"}
          width="35"
          height="34"
          patternUnits="userSpaceOnUse"
        >
          <path fill="#ffda98" d="M8 2Q8 9 15 9Q8 9 8 16Q8 9 1 9Q8 9 8 2" />
          <circle cx="25" cy="25" r="2" fill="#fff2b4" />
        </pattern>
      </defs>
      <ellipse
        cx="180"
        cy="275"
        rx="122"
        ry="15"
        fill="#02071d"
        opacity=".18"
      />
      <g className={s.parcel}>
        <path d="M68 141L219 123 290 145 226 184Z" fill="#81220a" />
        <g className={s.pdf}>
          <path
            d="M132 57h76l28 27v113H132Z"
            fill="#fff"
            stroke="#182c55"
            strokeWidth="4"
          />
          <path d="M208 57v28h28" fill="#bfd7ff" />
          <path d="M146 78h42m-42 12h30" stroke="#10172c" strokeWidth="6" />
          <path
            d="M146 123h14m5-8h14m5 5h14m5-19h14"
            stroke="#ff511a"
            strokeWidth="10"
          />
          <path d="M146 140h73m-73 10h48" stroke="#b7c3d6" strokeWidth="4" />
        </g>
        <path d="M69 141l155 16v118L69 256Z" fill={paint("box")} />
        <path
          d="M69 141l155 16v118L69 256Z"
          fill={paint("paper")}
          opacity=".8"
        />
        <path d="M224 157l66-14v107l-66 25Z" fill={paint("edge")} />
        <path
          d="M224 157l66-14v107l-66 25Z"
          fill={paint("paper")}
          opacity=".45"
        />
        <path d="M132 146l32 3v119l-32-4Z" fill={paint("gold")} />
        <path d="M249 150l18-5v114l-18 7Z" fill="#ffae19" />
        <g className={s.lid}>
          <path d="M59 122l76-20 163 11-74 25Z" fill="#ff995b" />
          <path d="M59 122l165 16v32L59 151Z" fill={paint("box")} />
          <path d="M224 138l74-25v29l-74 28Z" fill={paint("edge")} />
          <path d="M128 129l75-23 32 3-70 23v31l-37-4Z" fill={paint("gold")} />
          <path d="M86 115l22-6 164 13v30l-21 8v-31Z" fill={paint("gold")} />
          <path
            d="M179 114Q147 59 90 82Q82 121 180 124M179 114Q220 57 258 76Q273 116 179 124"
            fill="#b85300"
            stroke="#ffa60d"
            strokeWidth="6"
          />
          <path
            d="M180 115Q135 31 94 75L86 98Q120 72 177 123M180 115Q222 33 253 65L264 95Q235 67 187 123"
            fill={paint("gold")}
          />
          <path
            d="M174 119Q118 113 111 173l-16-19-18 9Q96 110 174 112M186 116Q241 101 251 180l-22-17-12 16Q224 125 186 125"
            fill={paint("gold")}
          />
          <rect
            x="163"
            y="100"
            width="34"
            height="29"
            rx="10"
            fill={paint("gold")}
          />
        </g>
      </g>
      {Array.from({ length: 14 }, (_, i) => (
        <g key={i} transform={`translate(180 157) rotate(${(i * 360) / 14})`}>
          <path
            className={s.spark}
            style={{ animationDelay: (i % 3) * 0.09 + "s" }}
            fill={["#ffd95a", "#ff6837", "#fff"][i % 3]}
            d="M0 -12Q1 0 10 0Q1 0 0 12Q-1 0 -10 0Q-1 0 0 -12"
          />
        </g>
      ))}
    </svg>
  );
}
