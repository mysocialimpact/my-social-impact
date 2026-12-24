import { ImageResponse } from "next/og";
export const dynamic = "force-static";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: "#090f23",
        color: "#fff7e9",
        height: "100%",
        width: "100%",
        padding: 70,
        fontSize: 42,
        justifyContent: "space-between",
      }}
    >
      <div>My Impact Director</div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 105,
          letterSpacing: -5,
          lineHeight: 1.03,
        }}
      >
        The African Impact<span style={{ color: "#ff6835" }}>Challenge.</span>
      </div>
      <div>Five minutes. A free review of your impact report.</div>
    </div>,
    { width: 1200, height: 630 },
  );
}
