import { useEffect } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import {
  MapContainer,
  Marker,
  Polygon,
  TileLayer,
  useMap,
} from "react-leaflet";

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const selectedIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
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
    <MapContainer center={center} zoom={19} style={{ height: "320px", width: "100%" }}>
      <MapCenter position={center} />
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {locatedImages.map(({ image, index, latitude: lat, longitude: lon }) => (
        <Marker
          key={`${image.name}-${index}`}
          position={[lat, lon]}
          eventHandlers={{ click: () => onSelect(index) }}
          title={`Open ${image.name}`}
          icon={index === selectedIndex ? selectedIcon : undefined}
        />
      ))}
      {cone && <Polygon positions={cone} />}
    </MapContainer>
  );
}
