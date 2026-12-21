"use client";
import { PublicationRecords } from "./reports";
import { useEffect, useState, useRef, useMemo } from "react";
import type * as Leaflet from "leaflet";
import "leaflet/dist/leaflet.css";
import { linkedin, africa, east, type Opportunity as O } from "@/lib/bi/model";
const views: Record<string, [number, number, number]> = {
  World: [22, 6, 1.35],
  Africa: [1, 16, 2.95],
  "East Africa": [1, 35, 4.65],
  UK: [54.7, -3.7, 5.45],
  "South West": [50.99, -3.3, 7.35],
};
type Mode =
  | "LinkedIn"
  | "Relationships"
  | "Opportunity"
  | "Research"
  | "Certification"
  | "Readiness";
const legends: Record<Mode, string[]> = {
  LinkedIn: ["Connected", "Other relationship", "Unchecked", "Not connected"],
  Relationships: ["Strong · 60+", "Developing", "Unknown", "Timely lead"],
  Opportunity: ["50 to 74", "25 to 49", "Below 25", "75+"],
  Research: ["Complete", "70% or more", "Below 70%", ""],
  Certification: ["Certified", "Former", "Uncertain", "New · 30 days"],
  Readiness: ["Ready", "Route found", "Research needed", "Follow-up due"],
};
const colours = ["#59f8ab", "#ffc264", "#c6cdd0", "#ff7fac"];
function colour(o: O, m: Mode) {
  if (m === "LinkedIn")
    return o.linked
      ? 0
      : o.warm
        ? 1
        : o.people.length &&
            o.people.every((p) => linkedin(o.rel, p.id) === "Not connected")
          ? 3
          : 2;
  if (m === "Certification")
    return o.recentlyCertified
      ? 3
      : o.org.data.certification === "Certified"
        ? 0
        : o.org.data.certification === "Former"
          ? 1
          : 2;
  if (m === "Readiness")
    return o.due
      ? 3
      : o.ready
        ? 0
        : o.email || o.org.data.businessEmail
          ? 1
          : 2;
  if (m === "Research")
    return o.completeness === 100 ? 0 : o.completeness >= 70 ? 1 : 2;
  if (m === "Opportunity")
    return o.score >= 75 ? 3 : o.score >= 50 ? 0 : o.score >= 25 ? 1 : 2;
  return o.timing >= 70 && o.score >= 35
    ? 3
    : o.capitalScore === null
      ? 2
      : o.capitalScore >= 60
        ? 0
        : 1;
}
function point(o: O): [number, number] {
  return [+o.org.data.latitude, +o.org.data.longitude];
}
function place(r: O) {
  const d = r.org.data;
  return [d.place, d.country]
    .filter((x, i, a) => x && a.indexOf(x) === i)
    .join(", ");
}
const title = (o: O) => o.org.data.name;
export default function Atlas({
  rows,
  open,
  full = false,
  initial = "World",
}: {
  rows: O[];
  open: (id: string) => void;
  full?: boolean;
  initial?: string;
}) {
  useEffect(() => {
    scopeSet(initial);
    Q("");
  }, [initial]);
  const host = useRef<HTMLDivElement>(null);
  const [layer, setLayer] = useState<{ map: Leaflet.Map; L: typeof Leaflet }>();
  const [error, fail] = useState(false);
  const [mode, modeSet] = useState<Mode>("Certification"),
    [scope, scopeSet] = useState(initial),
    [query, Q] = useState(""),
    [selection, pick] = useState<string[]>([]),
    [index, I] = useState(0);
  const shown = useMemo(
    () =>
      rows.filter((r) => {
        const d = r.org.data;
        if (
          !Number.isFinite(+d.latitude) ||
          !Number.isFinite(+d.longitude) ||
          !d.precision
        )
          return false;
        if (query)
          return [
            d.town,
            d.county,
            d.region,
            d.country,
            d.place,
            d.headquarters,
            d.name,
          ].some((x) => x?.toLowerCase().includes(query.toLowerCase().trim()));
        return (
          scope === "World" ||
          (scope === "UK" && d.country === "United Kingdom") ||
          (scope === "Africa" && africa.includes(d.country)) ||
          (scope === "East Africa" && east.includes(d.country)) ||
          (scope === "South West" && r.sw)
        );
      }),
    [rows, query, scope],
  );
  useEffect(() => {
    let live = true,
      map: Leaflet.Map | undefined,
      resize: ResizeObserver | undefined;
    const load = async () => {
      const L = await import("leaflet");
      if (!live || !host.current) return;
      map = L.map(host.current, {
        attributionControl: false,
        zoomControl: false,
        worldCopyJump: false,
        zoomSnap: 0.1,
        zoomDelta: 1,
        minZoom: 1,
        maxZoom: 12,
        scrollWheelZoom: false,
        preferCanvas: true,
        maxBounds: [
          [-85, -200],
          [85, 200],
        ],
        maxBoundsViscosity: 0.8,
      }).setView([20, 5], 1.5);
      L.control.zoom({ position: "bottomleft" }).addTo(map);
      resize = new ResizeObserver(() => map?.invalidateSize());
      resize.observe(host.current);
      const [land, areas, water] = await Promise.all(
        ["world", "regions", "lakes"].map((k) =>
          fetch("/atlas/" + k + ".json").then((r) => r.json()),
        ),
      );
      if (!live) return;
      L.geoJSON(land, {
        interactive: false,
        style: {
          color: "#637e70",
          weight: 0.65,
          fillColor: "#2a453b",
          fillOpacity: 0.96,
        },
      }).addTo(map);
      const outlines = L.geoJSON(areas, {
        interactive: false,
        style: { color: "#668777", weight: 0.65, opacity: 0.65, fill: false },
      });
      L.geoJSON(water, {
        interactive: false,
        style: {
          color: "#172622",
          weight: 0.45,
          fillColor: "#101c19",
          fillOpacity: 1,
        },
      }).addTo(map);
      const borders = () => {
        if (map && map.getZoom() > 4) outlines.addTo(map);
        else outlines.remove();
      };
      map.on("zoomend", borders);
      borders();
      setLayer({ L, map });
    };
    load().catch(() => {
      if (live) fail(true);
    });
    return () => {
      live = false;
      resize?.disconnect();
      map?.remove();
    };
  }, []);
  useEffect(() => {
    if (!layer) return;
    const { map, L } = layer;
    const [lat, lng, z] = views[scope];
    const narrow = map.getSize().x < 500;
    const bounds = L.latLngBounds(shown.map(point));
    if (bounds.isValid() && (query || shown.length <= 20))
      map.fitBounds(bounds, { padding: [38, 38], maxZoom: 9, animate: false });
    else
      map.setView(
        [lat, lng],
        Math.max(
          1,
          z +
            (scope === "World"
              ? Math.log2(map.getSize().x / 665)
              : narrow
                ? -0.55
                : 0),
        ),
        { animate: false },
      );
    pick([]);
    I(0);
  }, [layer, scope, query, shown]);
  useEffect(() => {
    if (!layer) return;
    const { map, L } = layer;
    const markers = L.layerGroup().addTo(map);
    const draw = () => {
      markers.clearLayers();
      const bins = new Map<string, { x: number; y: number; rows: O[] }>();
      const zoom = map.getZoom();
      const size = zoom > 8 ? 36 : 54;
      for (const r of shown) {
        const p = map.latLngToContainerPoint(point(r));
        if (
          p.x < 0 ||
          p.y < 0 ||
          p.x > map.getSize().x ||
          p.y > map.getSize().y
        )
          continue;
        const k = Math.floor(p.x / size) + "/" + Math.floor(p.y / size);
        if (!bins.has(k)) bins.set(k, { x: 0, y: 0, rows: [] });
        const b = bins.get(k)!;
        b.rows.push(r);
        b.x += p.x;
        b.y += p.y;
      }
      const compact: typeof bins extends Map<string, infer B> ? B[] : never =
        [];
      for (const b of [...bins.values()].sort(
        (a, b) => b.rows.length - a.rows.length,
      )) {
        const n = b.rows.length;
        const near = compact.find(
          (x) =>
            Math.hypot(
              b.x / n - x.x / x.rows.length,
              b.y / n - x.y / x.rows.length,
            ) < 46,
        );
        if (near) {
          near.rows.push(...b.rows);
          near.x += b.x;
          near.y += b.y;
        } else compact.push(b);
      }
      const labels: string[] = [];
      for (const b of compact) {
        const n = b.rows.length,
          centre = map.containerPointToLatLng([b.x / n, b.y / n]),
          first = b.rows[0];
        const counts = colours.map(
          (_, i) => b.rows.filter((x) => colour(x, mode) === i).length,
        );
        const size = n === 1 ? 15 : Math.min(51, 23 + Math.log(n) * 3.7);
        let percent = 0;
        const parts = counts
          .map((c, i) => {
            const start = percent;
            percent += (c / n) * 100;
            return colours[i] + " " + start + "% " + percent + "%";
          })
          .join(",");
        const el = document.createElement("span");
        el.className = "orbit" + (n === 1 ? " single" : "");
        el.style.background = "conic-gradient(" + parts + ")";
        const val = document.createElement("b");
        val.textContent = n > 1 ? String(n) : "";
        el.append(val);
        const desc = counts
          .map((v, i) => (v ? v + " " + legends[mode][i] : ""))
          .filter(Boolean)
          .join(", ");
        const label =
          n === 1 ? title(first) : n + " organisations near " + place(first);
        const marker = L.marker(centre, {
          title: label + " · " + desc,
          icon: L.divIcon({
            html: el,
            className: "signal",
            iconSize: [size, size],
          }),
          riseOnHover: true,
        }).addTo(markers);
        marker.getElement()?.setAttribute("aria-label", label + " · " + desc);
        marker.on("click", () => {
          pick(b.rows.map((x) => x.org.id));
          I(0);
          if (
            n > 1 &&
            zoom < 9 &&
            !b.rows.every((x) => place(x) === place(first))
          )
            map.setView(centre, Math.min(zoom + 1.8, 9), { animate: false });
        });
        const placeName =
          zoom < 4 ? first.org.data.country : first.org.data.place;
        if (
          placeName &&
          b.rows.every(
            (x) =>
              (zoom < 4 ? x.org.data.country : x.org.data.place) === placeName,
          ) &&
          labels.length < 5 &&
          !labels.includes(placeName) &&
          (n >= 3 || zoom >= 7)
        ) {
          labels.push(placeName);
          const tag = document.createElement("span");
          tag.textContent = placeName;
          marker.bindTooltip(tag, {
            permanent: true,
            direction: "bottom",
            offset: [0, size / 2 - 2],
            className: "geo-name",
          });
        }
      }
    };
    map.on("moveend resize", draw);
    draw();
    return () => {
      map.off("moveend resize", draw);
      markers.remove();
    };
  }, [layer, shown, mode]);
  const choices = selection.length
    ? shown.filter((x) => selection.includes(x.org.id))
    : shown;
  const selected = choices[index] || choices[0];
  return (
    <div className={"atlas" + (full ? " expanded" : "")}>
      <div className="atlas-top">
        <div className="kicker">
          Intelligence map{" "}
          <strong> / {shown.length.toLocaleString("en-GB")} located</strong>
        </div>
        <select
          aria-label="Colour map by"
          value={mode}
          onChange={(e) => modeSet(e.target.value as Mode)}
        >
          {Object.keys(legends).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="places">
        {Object.keys(views).map((x) => (
          <button
            key={x}
            aria-pressed={!query && scope === x}
            onClick={() => {
              scopeSet(x);
              Q("");
            }}
          >
            {x}
          </button>
        ))}
        <input
          type="search"
          aria-label="Find a place on the map"
          value={query}
          onChange={(e) => Q(e.target.value)}
          placeholder="Find a town, county or country"
        />
      </div>
      <div className="atlas-split">
        <div className="map-frame">
          <div
            ref={host}
            aria-label="Approximate business locations. Use zoom controls or select a cluster."
            className="geo"
          />
          {(!layer || !shown.length) && (
            <span className="atlas-loading">
              {error
                ? "Map unavailable"
                : !layer
                  ? "Loading atlas…"
                  : "No matching locations"}
            </span>
          )}
          <div className="geo-credit">
            Approximate · Natural Earth / GeoNames CC BY 4.0
          </div>
        </div>
        <section className="map-inspector">
          {selected ? (
            <>
              <div className="kicker">
                {selection.length ? "Selected" : "In view"} · {index + 1} /{" "}
                {choices.length}
              </div>
              <h3>{title(selected)}</h3>
              <PublicationRecords organisation={selected} />
              <p>
                {place(selected)}
                <br />
                <small>
                  Approximate · {selected.org.data.precision.toLowerCase()}{" "}
                  centre
                </small>
              </p>
              <p>
                {selected.org.data.industry} ·{" "}
                {selected.org.data.certification || "Uncertain"}
              </p>
              <p className="kicker">
                {selected.linked ? "LinkedIn confirmed · " : ""}
                {legends[mode][colour(selected, mode)]}
              </p>
              <button
                className="explore-link"
                onClick={() => open(selected.org.id)}
              >
                Open profile →
              </button>
              <div className="deck-actions">
                <button disabled={!index} onClick={() => I(index - 1)}>
                  ←
                </button>
                <button
                  disabled={index >= choices.length - 1}
                  onClick={() => I(index + 1)}
                >
                  →
                </button>
                {selection.length > 0 && (
                  <button
                    onClick={() => {
                      pick([]);
                      I(0);
                    }}
                  >
                    All pins
                  </button>
                )}
              </div>
            </>
          ) : (
            <p>Choose another area or clear your filters.</p>
          )}
        </section>
      </div>
      <div className="legend">
        {legends[mode].map(
          (s, i) =>
            s && (
              <span key={s}>
                <i style={{ background: colours[i] }} />
                {s}
              </span>
            ),
        )}
        <small>Cluster rings show the mix</small>
      </div>
    </div>
  );
}
