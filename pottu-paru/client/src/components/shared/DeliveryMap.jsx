import React, { useCallback, useState } from 'react';
import { GoogleMap, useJsApiLoader, Marker, DirectionsRenderer } from '@react-google-maps/api';

const mapContainerStyle = {
  width: '100%',
  height: '380px',
  borderRadius: '0.75rem',
};

// Default center (placeholder, should be overwritten by fitBounds)
const defaultCenter = { lat: 12.9716, lng: 77.5946 };

const DeliveryMap = ({ restaurantCoords, customerCoords, agentCoords, showRoute = false }) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY || ''
  });

  const [map, setMap] = useState(null);
  const [directions, setDirections] = useState(null);

  const onLoad = useCallback((map) => {
    setMap(map);
  }, []);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  // Update bounds when coords change
  React.useEffect(() => {
    if (map && isLoaded) {
      const bounds = new window.google.maps.LatLngBounds();
      if (restaurantCoords) bounds.extend(restaurantCoords);
      if (customerCoords) bounds.extend(customerCoords);
      if (agentCoords) bounds.extend(agentCoords);
      if (restaurantCoords || customerCoords || agentCoords) {
        map.fitBounds(bounds);
        // Prevent zooming too close if points are identical
        const listener = window.google.maps.event.addListener(map, "idle", function() { 
          if (map.getZoom() > 16) map.setZoom(16); 
          window.google.maps.event.removeListener(listener); 
        });
      }
    }
  }, [map, isLoaded, restaurantCoords, customerCoords, agentCoords]);

  // Fetch directions
  React.useEffect(() => {
    if (!isLoaded || !showRoute) return;

    const directionsService = new window.google.maps.DirectionsService();
    
    // Draw route from agent to customer if agent exists, else restaurant to customer
    const origin = agentCoords || restaurantCoords;
    const destination = customerCoords;

    if (origin && destination) {
      directionsService.route(
        {
          origin: origin,
          destination: destination,
          travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK) {
            setDirections(result);
          }
        }
      );
    }
  }, [isLoaded, showRoute, agentCoords, restaurantCoords, customerCoords]);

  if (!isLoaded) return <div className="w-full h-[380px] bg-gray-100 animate-pulse rounded-xl flex items-center justify-center text-gray-500">Loading Map...</div>;

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={restaurantCoords || defaultCenter}
      zoom={14}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{ disableDefaultUI: true, zoomControl: true }}
    >
      {/* Restaurant Marker */}
      {restaurantCoords && (
        <Marker 
          position={restaurantCoords} 
          icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png' }}
          title="Restaurant"
        />
      )}
      
      {/* Customer Marker */}
      {customerCoords && (
        <Marker 
          position={customerCoords} 
          icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/green-dot.png' }}
          title="Customer"
        />
      )}
      
      {/* Agent Marker */}
      {agentCoords && (
        <Marker 
          position={agentCoords} 
          icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png' }}
          title="Delivery Agent"
        />
      )}

      {/* Route */}
      {directions && (
        <DirectionsRenderer 
          directions={directions} 
          options={{ suppressMarkers: true, polylineOptions: { strokeColor: '#E8490F', strokeWeight: 5 } }}
        />
      )}
    </GoogleMap>
  );
};

export default DeliveryMap;
