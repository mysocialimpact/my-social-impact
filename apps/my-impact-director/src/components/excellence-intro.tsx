import Image from "next/image";
import "./excellence-intro.css";

const pillars = ["Purpose", "Leadership", "Data", "Delivery", "Communications"];

export function ExcellenceIntro({
  onExplore,
}: {
  onExplore?: (step: number) => void;
}) {
  return (
    <div className="ex-intro">
      <div>
        <Image
          src="/brand/excellence.png"
          alt="Social Impact Excellence"
          width={128}
          height={128}
          priority
        />
        <h2>
          Your journey towards <em>Social Impact Excellence</em> starts here.
        </h2>
      </div>
      <p>
        Discover what your report reveals about how you define, make, manage and
        measure impact.{onExplore && " Explore any pillar while you wait."}
      </p>
      <div className="ex-pillars">
        {pillars.map((name, i) => {
          const mark = (
            <>
              <Image
                alt=""
                width={66}
                height={66}
                src={"/brand/excellence/" + name.toLowerCase() + "-icon.png"}
              />
              {name}
            </>
          );
          return onExplore ? (
            <button key={name} onClick={() => onExplore(i + 1)}>
              {mark}
            </button>
          ) : (
            <span key={name}>{mark}</span>
          );
        })}
      </div>
    </div>
  );
}
