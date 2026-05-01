import React, { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom marker icons
const createColoredIcon = (color, emoji) => new L.DivIcon({
  html: `<div style="
    background:${color};
    width:32px;height:32px;
    border-radius:50%;
    border:3px solid white;
    box-shadow:0 2px 10px rgba(0,0,0,0.3);
    display:flex;align-items:center;justify-content:center;
    font-size:14px;
  ">${emoji}</div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -20],
  className: '',
});

const restaurantIcon = createColoredIcon('#E8640C', '🏪');
const customerIcon = createColoredIcon('#2D6A4F', '📍');

// ISSUE 3 FIX: Dynamic vehicle icon mapping
const VEHICLE_ICON_MAP = {
  walk:    { emoji: '🚶', label: 'Walking' },
  walking: { emoji: '🚶', label: 'Walking' },
  foot:    { emoji: '🚶', label: 'Walking' },
  bicycle: { emoji: '🚲', label: 'Bicycle' },
  cycle:   { emoji: '🚲', label: 'Bicycle' },
  bike:    { emoji: '🏍️', label: 'Bike' },
  scooter: { emoji: '🛵', label: 'Scooter' },
  car:     { emoji: '🚗', label: 'Car' },
  ev:      { emoji: '⚡', label: 'EV' },
  default: { emoji: '🏍️', label: 'Delivery Agent' },
};

const getVehicleIcon = (vehicleType) => {
  const key = (vehicleType || '').toLowerCase().trim();
  return VEHICLE_ICON_MAP[key] || VEHICLE_ICON_MAP.default;
};

const createAgentIcon = (vehicleType) => {
  const { emoji } = getVehicleIcon(vehicleType);
  return createColoredIcon('#3B82F6', emoji);
};

// Auto-fit bounds
const isValidCoord = (c) => c && typeof c.lat === 'number' && typeof c.lng === 'number' && isFinite(c.lat) && isFinite(c.lng);

const FitBounds = ({ restaurantCoords, customerCoords, agentCoords }) => {
  const map = useMap();

  useEffect(() => {
    try {
      const points = [];
      if (isValidCoord(restaurantCoords)) points.push([restaurantCoords.lat, restaurantCoords.lng]);
      if (isValidCoord(customerCoords)) points.push([customerCoords.lat, customerCoords.lng]);
      if (isValidCoord(agentCoords)) points.push([agentCoords.lat, agentCoords.lng]);

      if (points.length === 0) return;

      if (points.length === 1) {
        // Single point — just center on it
        map.setView(points[0], 15);
        return;
      }

      const bounds = L.latLngBounds(points);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }
    } catch (err) {
      console.warn('FitBounds error:', err);
    }
  }, [map, restaurantCoords, customerCoords, agentCoords]);

  return null;
};

// Real route line using OSRM with vehicleType-based travel mode
const RouteLine = ({ restaurantCoords, customerCoords, agentCoords, showRoute, vehicleType }) => {
  const map = useMap();
  const routeRef = useRef(null);
  const fetchedRef = useRef('');

  useEffect(() => {
    if (!showRoute) return;

    // Cleanup previous route
    if (routeRef.current) {
      map.removeLayer(routeRef.current);
      routeRef.current = null;
    }

    const origin = isValidCoord(agentCoords) ? agentCoords : isValidCoord(restaurantCoords) ? restaurantCoords : null;
    const destination = isValidCoord(customerCoords) ? customerCoords : null;
    if (!origin || !destination) return;

    // Build unique key to avoid refetching same route
    const key = `${origin.lat},${origin.lng}-${destination.lat},${destination.lng}`;
    if (fetchedRef.current === key) return;

    // Determine OSRM travel profile based on vehicle type
    const vt = (vehicleType || '').toLowerCase();
    let osrmProfile = 'driving';
    if (['walk', 'walking', 'foot'].includes(vt)) osrmProfile = 'foot';
    else if (['bicycle', 'cycle'].includes(vt)) osrmProfile = 'bike';

    const fetchRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/${osrmProfile}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();

        if (data.routes && data.routes[0]) {
          const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
          routeRef.current = L.polyline(coords, {
            color: '#E8640C',
            weight: 5,
            opacity: 0.85,
            lineCap: 'round',
            lineJoin: 'round',
          }).addTo(map);
          fetchedRef.current = key;
          return;
        }
      } catch (err) {
        console.warn('OSRM route failed, using straight line:', err);
      }

      // Fallback: dashed straight line
      const points = [];
      if (isValidCoord(restaurantCoords)) points.push([restaurantCoords.lat, restaurantCoords.lng]);
      if (isValidCoord(agentCoords)) points.push([agentCoords.lat, agentCoords.lng]);
      if (isValidCoord(customerCoords)) points.push([customerCoords.lat, customerCoords.lng]);

      if (points.length >= 2) {
        routeRef.current = L.polyline(points, {
          color: '#E8640C',
          weight: 4,
          opacity: 0.7,
          dashArray: '10, 14',
          lineCap: 'round',
        }).addTo(map);
      }
    };

    fetchRoute();

    return () => {
      if (routeRef.current) {
        map.removeLayer(routeRef.current);
      }
    };
  }, [map, showRoute, restaurantCoords, customerCoords, agentCoords, vehicleType]);

  return null;
};

// Default center (Bangalore)
const DEFAULT_CENTER = [12.9716, 77.5946];

const DeliveryMap = ({ restaurantCoords, customerCoords, agentCoords, showRoute = false, height = '380px', vehicleType = '' }) => {
  const center = isValidCoord(restaurantCoords)
    ? [restaurantCoords.lat, restaurantCoords.lng]
    : isValidCoord(customerCoords)
    ? [customerCoords.lat, customerCoords.lng]
    : isValidCoord(agentCoords)
    ? [agentCoords.lat, agentCoords.lng]
    : DEFAULT_CENTER;

  const hasAnyCoords = isValidCoord(restaurantCoords) || isValidCoord(customerCoords) || isValidCoord(agentCoords);
  const vehicleInfo = getVehicleIcon(vehicleType);
  const agentMarkerIcon = createAgentIcon(vehicleType);

  if (!hasAnyCoords) {
    return (
      <div style={{
        height,
        backgroundColor: '#F8F5F0',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: '8px',
        width: '100%',
        boxSizing: 'border-box',
      }}>
        <span style={{ fontSize: '2rem' }}>🗺️</span>
        <p style={{ color: '#5C5249', fontWeight: 600, margin: 0 }}>
          Map will appear when location is available
        </p>
        <p style={{ color: '#9C9189', fontSize: '0.8rem', margin: 0 }}>
          Waiting for coordinates...
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative' }}>
      <MapContainer
        center={center}
        zoom={14}
        style={{
          height,
          width: '100%',
          borderRadius: '12px',
          zIndex: 1,
        }}
        scrollWheelZoom={true}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <FitBounds
          restaurantCoords={restaurantCoords}
          customerCoords={customerCoords}
          agentCoords={agentCoords}
        />

        <RouteLine
          restaurantCoords={restaurantCoords}
          customerCoords={customerCoords}
          agentCoords={agentCoords}
          showRoute={showRoute}
          vehicleType={vehicleType}
        />

        {/* Restaurant Marker */}
        {isValidCoord(restaurantCoords) && (
          <Marker position={[restaurantCoords.lat, restaurantCoords.lng]} icon={restaurantIcon}>
            <Popup>
              <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>🏪 Restaurant</div>
              <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Pickup location</div>
            </Popup>
          </Marker>
        )}

        {/* Customer Marker */}
        {isValidCoord(customerCoords) && (
          <Marker position={[customerCoords.lat, customerCoords.lng]} icon={customerIcon}>
            <Popup>
              <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>📍 Delivery Location</div>
              <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Drop-off point</div>
            </Popup>
          </Marker>
        )}

        {/* Agent Marker — dynamic vehicle icon */}
        {isValidCoord(agentCoords) && (
          <Marker position={[agentCoords.lat, agentCoords.lng]} icon={agentMarkerIcon}>
            <Popup>
              <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{vehicleInfo.emoji} {vehicleInfo.label}</div>
              <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Live location</div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Map legend */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        backgroundColor: 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(8px)',
        borderRadius: '8px',
        padding: '8px 12px',
        fontSize: '0.7rem',
        display: 'flex',
        gap: '12px',
        zIndex: 1000,
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      }}>
        {restaurantCoords && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#E8640C', display: 'inline-block' }} />
            Restaurant
          </span>
        )}
        {customerCoords && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2D6A4F', display: 'inline-block' }} />
            Customer
          </span>
        )}
        {agentCoords && (
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#3B82F6', display: 'inline-block' }} />
            {vehicleInfo.emoji} {vehicleInfo.label}
          </span>
        )}
      </div>
    </div>
  );
};

export default DeliveryMap;
