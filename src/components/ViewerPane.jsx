import { useEffect, useRef, useState } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import "@photo-sphere-viewer/core/index.css";
import MapView from "./MapView";
import { bearing } from "../utils/bearing";

export default function ViewerPane({ images }) {
  const viewerRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [yaw, setYaw] = useState(0);

  useEffect(() => {
    if (!images.length || !viewerRef.current) return undefined;

    const viewer = new Viewer({
      container: viewerRef.current,
      panorama: images[index].url,
      navbar: ["zoom", "fullscreen"],
    });

    viewer.addEventListener("position-updated", ({ position }) => {
      setYaw((((position.yaw * 180) / Math.PI) + 360) % 360);
    });

    return () => viewer.destroy();
  }, [index, images]);

  let route = 0;
  if (index > 0) {
    const previous = images[index - 1].metadata || {};
    const current = images[index].metadata || {};
    if (
      Number.isFinite(previous.latitude) &&
      Number.isFinite(previous.longitude) &&
      Number.isFinite(current.latitude) &&
      Number.isFinite(current.longitude)
    ) {
      route = bearing(
        previous.latitude,
        previous.longitude,
        current.latitude,
        current.longitude,
      );
    }
  }

  const heading = (yaw + route) % 360;

  function handlePhotoClick(event) {
    // Leave Photo Sphere Viewer controls (zoom/fullscreen) clickable as usual.
    if (event.target.closest("button, a, [role='button']")) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const clickedLeftHalf = event.clientX < bounds.left + bounds.width / 2;

    if (clickedLeftHalf) {
      setIndex((current) => Math.max(0, current - 1));
    } else {
      setIndex((current) => Math.min(images.length - 1, current + 1));
    }
  }

  return (
    <>
      <div
        className="photo-viewer"
        onClick={handlePhotoClick}
        title="Click the left or right side of the photo to navigate"
        style={{ width: "100%", height: "60vh", minHeight: "360px" }}
      >
        <div
          ref={viewerRef}
          className="photo-viewer__canvas"
          style={{ width: "100%", height: "100%" }}
        />
      </div>
      <p className="photo-viewer__hint">
        Click the left or right side of the photo to go back or forward
      </p>
      <div>Heading: {Math.round(heading)}°</div>
      <MapView
        images={images}
        selectedIndex={index}
        heading={heading}
        onSelect={setIndex}
      />
    </>
  );
}
