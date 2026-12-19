import { ImageResponse } from "next/og";

export const alt =
  "FlickVerse – movie cast, ratings, trailers and where to watch in India";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// CHANGED: pinned. ImageResponse runs Satori (JSX → SVG) then resvg (SVG → PNG), which is
// 50–200 ms of CPU — far over the 10 ms budget. Build-time render only, never again.
export const dynamic = "force-static";
export const revalidate = false;

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "linear-gradient(135deg, #050809 0%, #0b2a26 100%)",
        color: "white",
      }}
    >
      <div
        style={{
          fontSize: 28,
          color: "#6ee7b7",
          letterSpacing: 4,
          textTransform: "uppercase",
        }}
      >
        Movies • Cast • Streaming
      </div>
      <div style={{ fontSize: 120, fontWeight: 800, marginTop: 16 }}>
        FlickVerse
      </div>
      <div style={{ fontSize: 38, color: "#cbd5e1", marginTop: 12 }}>
        Find what to watch in India: ratings, trailers and where to stream.
      </div>
    </div>,
    size,
  );
}