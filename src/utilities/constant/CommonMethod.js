import Geolocation from '@react-native-community/geolocation';
import { Linking, PermissionsAndroid, Platform } from 'react-native';
import {alertMessageType} from '../enum/Enum';
import AsyncStorage from '@react-native-async-storage/async-storage';
export const getMessageColorByCode = code => {
  for (let key in alertMessageType) {
    if (alertMessageType[key].code == code) {
      return alertMessageType[key].color;
    }
  }
};

export async function getToken() {
  try {
    return await AsyncStorage.getItem('token');
  } catch (error) {
    console.error('Error retrieving token:', error);
    return null;
  }
}


export async function getUser() {
  try {
    const userData = await AsyncStorage.getItem('appUser');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error retrieving user data:', error);
    return null;
  }
}

export const requestAllPermissions = async (navigation) => {
  try {
    // Request required permissions
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CALL_PHONE,
      PermissionsAndroid.PERMISSIONS.SEND_SMS,
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
      PermissionsAndroid.PERMISSIONS.READ_SMS,
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);

    if (
      granted[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION] !== PermissionsAndroid.RESULTS.GRANTED
    ) {
      console.log('❌ Foreground location permission denied');
      return false;
    }


    // Request background location permission (Android 10+)
    if (Platform.Version >= 29) {
      const backgroundGranted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_BACKGROUND_LOCATION
      );

      if (backgroundGranted !== PermissionsAndroid.RESULTS.GRANTED) {
        console.log('❌ Background location permission denied');
        return false;
      }
    }

    // Function to fetch location and handle disabled location services
    const fetchLocation = () => {
      Geolocation.getCurrentPosition(
        async (position) => {
          await AsyncStorage.setItem('currentLocation', JSON.stringify(position.coords));
          if (navigation) {
            navigation.navigate('MapScreen', { location: position.coords });
          }
        },
        (error) => {
          if (error.code === 2) {
            console.log('⚠️ Location services are disabled. Redirecting to Location Settings...');
            openLocationSettings(); // Open device location settings
          } else {
            console.warn('⚠️ Error getting location:', error.message);
          }
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
      );
    };    
    // Fetch location initially
    fetchLocation();
    
    return true;
  } catch (err) {
    console.warn(err);
    return false;
  }
};

export const openLocationSettings = () => {
  if (Platform.OS === 'android') {
    Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS');
  } else {
    Linking.openURL('App-Prefs:root=LOCATION_SERVICES');
  }
};