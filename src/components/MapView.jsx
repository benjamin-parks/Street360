import { useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import {
  LayersControl,
  MapContainer,
  Marker,
  Polygon,
  TileLayer,
  useMap,
} from "react-leaflet";

const { BaseLayer } = LayersControl;

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const defaultIcon = new L.Icon.Default();
const greenMarkerSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="25" height="41" viewBox="0 0 25 41">
    <path fill="#2e9d50" stroke="#fff" stroke-width="1.5" d="M12.5 1C6.2 1 1 6.2 1 12.5c0 8.1 11.5 27 11.5 27s11.5-18.9 11.5-27C24 6.2 18.8 1 12.5 1z"/>
    <circle cx="12.5" cy="12.5" r="4" fill="#fff"/>
  </svg>
`;

const selectedIcon = new L.Icon({
  iconUrl: `data:image/svg+xml,${encodeURIComponent(greenMarkerSvg)}`,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapCenter({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) map.setView(position, map.getZoom());
  }, [map, position]);

  return null;
}

export default function MapView({ images, selectedIndex, heading, onSelect }) {
  const locatedImages = images
    .map((image, index) => ({
      image,
      index,
      latitude: image.metadata?.latitude,
      longitude: image.metadata?.longitude,
    }))
    .filter(({ latitude, longitude }) =>
      Number.isFinite(latitude) && Number.isFinite(longitude),
    );

  if (locatedImages.length === 0) return null;

  const selected = locatedImages.find(({ index }) => index === selectedIndex);
  const centerImage = selected || locatedImages[0];
  const center = [centerImage.latitude, centerImage.longitude];
  const selectedImage = images[selectedIndex];
  const latitude = selectedImage?.metadata?.latitude;
  const longitude = selectedImage?.metadata?.longitude;
  const hasSelectedLocation =
    Number.isFinite(latitude) && Number.isFinite(longitude);

  const len = 0.00012;
  const angle = (heading * Math.PI) / 180;
  const cone = hasSelectedLocation
    ? [
        [latitude, longitude],
        [
          latitude + Math.cos(angle - 0.35) * len,
          longitude + Math.sin(angle - 0.35) * len,
        ],
        [
          latitude + Math.cos(angle + 0.35) * len,
          longitude + Math.sin(angle + 0.35) * len,
        ],
      ]
    : null;

  return (
    <MapContainer center={center} zoom={19} style={{ height: "100%", width: "100%" }}>
      <MapCenter position={center} />
      <LayersControl position="topright">
        <BaseLayer checked name="Satellite">
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community'
          />
        </BaseLayer>
        <BaseLayer name="Street map">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
        </BaseLayer>
      </LayersControl>
      {locatedImages.map(({ image, index, latitude: lat, longitude: lon }) => (
        <Marker
          key={`${image.name}-${index}`}
          position={[lat, lon]}
          eventHandlers={{ click: () => onSelect(index) }}
          title={`Open ${image.name}`}
          icon={index === selectedIndex ? selectedIcon : defaultIcon}
        />
      ))}
      {cone && <Polygon positions={cone} />}
    </MapContainer>
  );
}
