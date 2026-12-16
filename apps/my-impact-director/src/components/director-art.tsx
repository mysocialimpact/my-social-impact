"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import s from "@/app/director.module.css";

const Portrait = dynamic(
  () => import("@/app/beyond-the-report/contents").then((mod) => mod.Portrait),
  { ssr: false },
);
export function Mind() {
  const frame = useRef<HTMLDivElement>(null);
  const [show, load] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true);
          watch.disconnect();
        }
      },
      { rootMargin: "450px" },
    );
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div className={s.mind} ref={frame}>
      {show ? <Portrait identity="marcus" /> : <div className={s.poster} />}
    </div>
  );
}
