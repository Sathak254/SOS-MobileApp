import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, Modal } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import MapViewDirections from 'react-native-maps-directions';
import { openLocationSettings, requestAllPermissions } from '../utilities/constant/CommonMethod';
import Loader from '../shared/Loader';
import { alertMessageType } from '../utilities/enum/Enum';

const GOOGLE_MAPS_APIKEY = 'AIzaSyASIyFppnD1RLk5swr8-5MjnTmgRNcvzh8';

export default function Map() {
  const [region, setRegion] = useState(null);
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState({
    latitude: 37.7749,
    longitude: -122.4194,
  });
  const mapRef = useRef(null);
    const [loader, setLoader] = useState(false);
    const [alertMessage, setAlertMessage] = useState({
      message: '',
      timestamp: Date.now(),
    });
    const [alertType, setAlertType] = useState('');
    const alertMessagePopUp = (message, messageType) => {
      setAlertMessage({message: message, timestamp: new Date()});
      setAlertType(messageType);
    };
  
  
  const getCurrentLocation = async () => {
    const hasPermission = await requestAllPermissions(); 
    if (!hasPermission) {
       alertMessagePopUp('Please Enable Permission and location!',alertMessageType.DANGER.code);
      return;
    }
    setLoader(true);
    Geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setOrigin({ latitude, longitude });
        setRegion({
          latitude,
          longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        });
        setLoader(false);
      },
      (error) => {
        console.log("❌ Error fetching location:", error);

      if (error.code === 2) { // Error code 2 = Location services disabled
        alertMessagePopUp('⚠️ Location services are disabled. Please enable them.', alertMessageType.DANGER.code);
        openLocationSettings(); // Open settings only if location is disabled
      } else {
        alertMessagePopUp('❌ Error fetching location!', alertMessageType.DANGER.code);
      }

      setLoader(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 1000,
      }
    );
  };
  
  useEffect(() => {
    getCurrentLocation();
  }, []);
  

  return (
    <View style={styles.container}>
        <MapView
          ref={mapRef}
          style={styles.map}
          initialRegion={region}
          showsUserLocation
          followsUserLocation
        >
          {origin && <Marker coordinate={origin} title="Your Location" />}
          {destination && <Marker coordinate={destination} title="Destination" pinColor="blue" />}
          {origin && destination && (
            <MapViewDirections
              origin={origin}
              destination={destination}
              apikey={GOOGLE_MAPS_APIKEY}
              strokeWidth={4}
              strokeColor="blue"
              onReady={result => {
                mapRef.current.fitToCoordinates(result.coordinates, {
                  edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
                  animated: true,
                });
              }}
            />
          )}
        </MapView>
        <Modal visible={loader} transparent>
                <Loader />
              </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
});
