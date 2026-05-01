import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default icon issue
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const pinIcon = new L.Icon({
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Component to handle click events on the map
const ClickHandler = ({ onLocationSelect }) => {
  useMapEvents({
    click(e) {
      onLocationSelect({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
};

// Component to recenter map
const RecenterMap = ({ center }) => {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 15);
    }
  }, [center, map]);
  return null;
};

/**
 * LocationPicker — Interactive map for selecting a location (lat/lng).
 * 
 * Props:
 * - value: { lat, lng } | null — current selected location
 * - onChange: (location: { lat, lng }) => void — callback when location changes
 * - height: string — map height (default '320px')
 * - label: string — label text (default 'Pin Your Location')
 * - placeholder: string — search input placeholder
 */
const LocationPicker = ({
  value = null,
  onChange,
  height = '320px',
  label = 'Pin Your Location',
  placeholder = 'Search for an address...',
}) => {
  const [position, setPosition] = useState(value);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const searchTimeoutRef = useRef(null);

  // Default center (Bangalore)
  const defaultCenter = [12.9716, 77.5946];
  const center = position ? [position.lat, position.lng] : defaultCenter;

  const handleLocationSelect = (loc) => {
    setPosition(loc);
    onChange && onChange(loc);
    setSearchResults([]);
  };

  // Reverse geocode to get address from coordinates
  const reverseGeocode = async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await res.json();
      return data.display_name || '';
    } catch {
      return '';
    }
  };

  // Search addresses using Nominatim (free geocoding)
  const handleSearch = async (query) => {
    if (!query || query.length < 3) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=in`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const data = await res.json();
      setSearchResults(data.map(item => ({
        name: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
      })));
    } catch (err) {
      console.error('Geocoding failed:', err);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounced search
  const handleSearchInput = (value) => {
    setSearchQuery(value);
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => handleSearch(value), 400);
  };

  // Use browser geolocation
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        handleLocationSelect(loc);
        setIsLocating(false);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{
        display: 'block',
        fontSize: '0.75rem',
        fontWeight: 500,
        color: '#5C5249',
        marginBottom: '8px',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
      }}>{label}</label>

      {/* Search bar */}
      <div style={{ position: 'relative', marginBottom: '10px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchInput(e.target.value)}
              placeholder={placeholder}
              style={{
                width: '100%',
                padding: '10px 14px',
                paddingLeft: '36px',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid #EDE8E0',
                borderRadius: '10px',
                fontSize: '0.875rem',
                color: '#1A1208',
                fontFamily: 'inherit',
                outline: 'none',
                boxSizing: 'border-box',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#E8640C';
                e.target.style.boxShadow = '0 0 0 3px rgba(232,100,12,0.12)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#EDE8E0';
                e.target.style.boxShadow = 'none';
              }}
            />
            <span style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '0.9rem',
              pointerEvents: 'none',
            }}>🔍</span>
          </div>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            style={{
              padding: '10px 14px',
              backgroundColor: '#F8F5F0',
              border: '1.5px solid #EDE8E0',
              borderRadius: '10px',
              cursor: isLocating ? 'wait' : 'pointer',
              fontFamily: 'inherit',
              fontSize: '0.875rem',
              fontWeight: 600,
              color: '#5C5249',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            📍 {isLocating ? 'Finding...' : 'Use GPS'}
          </button>
        </div>

        {/* Search results dropdown */}
        {searchResults.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: 'white',
            border: '1px solid #EDE8E0',
            borderRadius: '10px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
            zIndex: 1000,
            maxHeight: '200px',
            overflowY: 'auto',
            marginTop: '4px',
          }}>
            {searchResults.map((result, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  handleLocationSelect({ lat: result.lat, lng: result.lng });
                  setSearchQuery(result.name.split(',').slice(0, 2).join(', '));
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  textAlign: 'left',
                  border: 'none',
                  borderBottom: idx < searchResults.length - 1 ? '1px solid #F0EDE8' : 'none',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  color: '#1A1208',
                  lineHeight: 1.4,
                  fontFamily: 'inherit',
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FFF5EE'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
              >
                📍 {result.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map */}
      <div style={{
        borderRadius: '12px',
        overflow: 'hidden',
        border: '1.5px solid #EDE8E0',
      }}>
        <MapContainer
          center={center}
          zoom={position ? 15 : 12}
          style={{ height, width: '100%', zIndex: 1 }}
          scrollWheelZoom={true}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onLocationSelect={handleLocationSelect} />
          {position && <RecenterMap center={[position.lat, position.lng]} />}
          {position && (
            <Marker position={[position.lat, position.lng]} icon={pinIcon}>
              <Popup>
                <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>📍 Selected Location</div>
                <div style={{ fontSize: '0.7rem', color: '#5C5249' }}>
                  {position.lat.toFixed(6)}, {position.lng.toFixed(6)}
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Coordinates display */}
      {position && (
        <div style={{
          marginTop: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.75rem',
          color: '#5C5249',
        }}>
          <span style={{
            backgroundColor: '#E8F5EE',
            color: '#2D6A4F',
            padding: '3px 8px',
            borderRadius: '6px',
            fontWeight: 600,
            fontSize: '0.7rem',
          }}>✓ Location Set</span>
          <span>{position.lat.toFixed(5)}, {position.lng.toFixed(5)}</span>
        </div>
      )}

      {!position && (
        <p style={{
          marginTop: '6px',
          fontSize: '0.75rem',
          color: '#9C9189',
        }}>
          Click on the map, search an address, or use GPS to set your location
        </p>
      )}
    </div>
  );
};

export default LocationPicker;
