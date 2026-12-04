import { useState } from "react";
import UploadBox from "./components/UploadBox";
import ViewerPane from "./components/ViewerPane";

export default function App() {
  const [images, setImages] = useState([]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <p className="app-eyebrow">360° photo explorer</p>
        <h1>Street360</h1>
        <p className="app-subtitle">
          Explore your GoPro photos as an interactive street-level journey.
        </p>
      </header>

      <UploadBox onLoaded={setImages} />

      {images.length > 0 ? (
        <ViewerPane images={images} />
      ) : (
        <section className="empty-state" aria-label="Getting started">
          <span className="empty-state__icon" aria-hidden="true">◎</span>
          <h2>Your journey starts here</h2>
          <p>Upload geotagged 360° photos to explore them on the map.</p>
        </section>
      )}
    </main>
  );
}
