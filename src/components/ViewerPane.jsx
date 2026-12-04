import { useEffect, useRef, useState } from "react";
import { Viewer } from "@photo-sphere-viewer/core";
import "@photo-sphere-viewer/core/index.css";
import MapView from "./MapView";
import { bearing } from "../utils/bearing";

const normalizeAngle = (angle) => ((angle % 360) + 360) % 360;

function angleDifference(first, second) {
  const difference = Math.abs(normalizeAngle(first) - normalizeAngle(second));
  return Math.min(difference, 360 - difference);
}

function distanceBetween(first, second) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.latitude - first.latitude);
  const longitudeDifference = radians(second.longitude - first.longitude);
  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(first.latitude)) *
      Math.cos(radians(second.latitude)) *
      Math.sin(longitudeDifference / 2) ** 2;

  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function ViewerPane({ images }) {
  const viewerRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [yaw, setYaw] = useState(0);
  const [viewerError, setViewerError] = useState("");

  useEffect(() => {
    if (!images.length || !viewerRef.current) return undefined;

    setViewerError("");
    let viewer;

    try {
      viewer = new Viewer({
        container: viewerRef.current,
        panorama: images[index].url,
        navbar: ["zoom", "fullscreen"],
      });
    } catch (error) {
      setViewerError(error.message || "This image could not be opened as a 360° panorama.");
      return undefined;
    }

    const onPositionUpdated = ({ position }) => {
      setYaw(normalizeAngle((position.yaw * 180) / Math.PI));
    };
    const onPanoramaError = (event) => {
      const message = event?.data?.message || event?.message;
      setViewerError(message || "This image could not be opened as a 360° panorama.");
    };

    viewer.addEventListener("position-updated", onPositionUpdated);
    viewer.addEventListener("panorama-error", onPanoramaError);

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

  const heading = normalizeAngle(yaw + route);

  function handleDoubleClick(event) {
    // Prevent the viewer's default double-click action; panning remains unaffected.
    event.preventDefault();
    event.stopPropagation();

    const current = images[index]?.metadata || {};
    if (
      !Number.isFinite(current.latitude) ||
      !Number.isFinite(current.longitude)
    ) {
      return;
    }

    const candidates = images
      .map((image, candidateIndex) => ({
        image,
        index: candidateIndex,
        metadata: image.metadata || {},
      }))
      .filter(({ index: candidateIndex, metadata }) =>
        candidateIndex !== index &&
        Number.isFinite(metadata.latitude) &&
        Number.isFinite(metadata.longitude),
      )
      .map((candidate) => ({
        ...candidate,
        direction: bearing(
          current.latitude,
          current.longitude,
          candidate.metadata.latitude,
          candidate.metadata.longitude,
        ),
        distance: distanceBetween(current, candidate.metadata),
      }))
      .map((candidate) => ({
        ...candidate,
        angle: angleDifference(candidate.direction, heading),
      }))
      // Only consider photos in the forward 60-degree view corridor.
      .filter((candidate) => candidate.angle <= 60)
      // Of those, open the geographically nearest photo.
      .sort((first, second) =>
        first.distance - second.distance || first.angle - second.angle,
      );

    if (candidates.length > 0) setIndex(candidates[0].index);
  }

  return (
    <>
      <div className="viewer-layout">
        <section className="viewer-layout__panorama">
          <div
            className="photo-viewer"
            onDoubleClickCapture={handleDoubleClick}
            title="Pan normally; double-click to open the nearest photo in the direction you are looking"
          >
            <div ref={viewerRef} className="photo-viewer__canvas" />
          </div>
          {viewerError && (
            <p role="alert" className="photo-viewer__error">
              Could not display {images[index]?.name || "this image"} as a 360° panorama: {viewerError}
            </p>
          )}
          <p className="photo-viewer__hint">
            Pan to look around. Double-click to open the nearest photo in the direction you are looking.
          </p>
          <div>Heading: {Math.round(heading)}°</div>
        </section>
        <section className="viewer-layout__map" aria-label="Photo locations map">
          <MapView
            images={images}
            selectedIndex={index}
            heading={heading}
            onSelect={setIndex}
          />
        </section>
      </div>
    </>
  );
}
