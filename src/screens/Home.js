import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Animated,
  Easing,
  Linking,
  Modal,
  Platform,
  Button,
} from 'react-native';
import React, { useEffect, useRef, useState } from 'react';
import LinearGradient from 'react-native-linear-gradient';
import { Colors } from '../utilities/styles/GlobalStyles';
import {
  fetchCurrentLocation,
  getUser,
  requestAllPermissions,
} from '../utilities/constant/CommonMethod';
import AlertMessage from '../shared/AlertMessage';
import Loader from '../shared/Loader';
import { alertMessageType } from '../utilities/enum/Enum';
import { getEmergencyContacts } from '../api/EmergencyContactApiService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import RNFS from 'react-native-fs';

const audioRecorderPlayer = new AudioRecorderPlayer();


export default function Home() {
  const animationValue = useRef(new Animated.Value(0)).current;
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const [timeoutId, setTimeoutId] = useState(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [contacts, setContacts] = useState([]);
  const [loader, setLoader] = useState(false);
  const [alertMessage, setAlertMessage] = useState({
    message: '',
    timestamp: Date.now(),
  });
  const [alertType, setAlertType] = useState('');
  const alertMessagePopUp = (message, messageType) => {
    setAlertMessage({ message: message, timestamp: new Date() });
    setAlertType(messageType);
  };

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(animationValue, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: false,
        }),
        Animated.timing(animationValue, {
          toValue: 0,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: false,
        }),
      ]),
    ).start();
  }, [animationValue]);

  const borderColor = animationValue.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: ['#FFD700', '#FF4500', '#FF0000'],
  });

  const scale1 = animationValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.2],
  });

  const scale2 = animationValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1.2, 1.4],
  });

  const scale3 = animationValue.interpolate({
    inputRange: [0, 1],
    outputRange: [1.4, 1.6],
  });

  useEffect(() => {
    getEmergencyContactList();
  }, []);

  const getEmergencyContactList = async () => {
    try {
      setLoader(true);
      const permissionGranted = await requestAllPermissions();
      if (!permissionGranted) {
        alertMessagePopUp(
          'Permission denied. Cannot send SMS!',
          alertMessageType.DANGER.code,
        );
      }
      const user = await getUser();
      const res = await getEmergencyContacts(user.id);
      const contactList = Array.isArray(res.data.data) ? res.data.data : [];
      if (contactList.length === 0) {
        alertMessagePopUp(
          'No emergency contacts found!',
          alertMessageType.DANGER.code,
        );
      }
      setLoader(false);
      setContacts(contactList);
    } catch (error) {
      setLoader(false);
      console.error('Error fetching contacts:', error);
      alertMessagePopUp(
        'Failed to fetch emergency contacts!',
        alertMessageType.DANGER.code,
      );
    }
  };

  const sendMsg = async () => {
    const hasPermission = await requestAllPermissions();
    if (!hasPermission) return;

    const customMsg = await AsyncStorage.getItem('customEmergencyMsg');
    const currentLocation = await AsyncStorage.getItem('currentLocation');
    const phoneNumbers = contacts.map(c => c.contactNumber).join(';');
    const { latitude, longitude } = JSON.parse(currentLocation);
    // Create the message
    const message = encodeURIComponent(
      customMsg
        ? `🚨 SOS ALERT! ${customMsg} \n📍 My Location: https://www.google.com/maps?q=${latitude},${longitude}`
        : `🚨 SOS ALERT! I need help. Please contact me immediately. \n📍 My Location: https://www.google.com/maps?q=${latitude},${longitude}`
    );    Linking.openURL(`sms:${phoneNumbers}?body=${message}`);
    setIsModalVisible(false)
  };

  const handleSOSClick = () => {
    if (contacts.length > 0) {
      setIsModalVisible(true);
      setCountdown(5);

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      const id = setTimeout(() => {
        sendMsg();
        setIsModalVisible(false);
      }, 5000);

      setTimeoutId(id);

      const interval = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);

      setTimeout(() => clearInterval(interval), 5000);
    } else {
      alertMessagePopUp(
        'Please add Emergency Contacts!',
        alertMessageType.DANGER.code,
      );
    }
  };

  const handleCancel = () => {
    if (timeoutId) clearTimeout(timeoutId);
    setIsModalVisible(false);
  };

  // Start recording audio
  const startRecording = async () => {
    const hasPermission = await requestAllPermissions();
    if (!hasPermission) {
      alert('Permission denied! Cannot record audio.');
      return;
    }
    if (timeoutId) {
      clearTimeout(timeoutId);
    }

    try {
      setIsRecording(true);
      const path = Platform.select({
        ios: `${RNFS.DocumentDirectoryPath}/recorded_audio.m4a`, // iOS path
        android: `${RNFS.CachesDirectoryPath}/recorded_audio.mp4`, // Android path
      });

      const audioPath = await audioRecorderPlayer.startRecorder(path);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Failed to start recording.');
    }
  };

  // Stop recording and save the file
  const stopRecording = async () => {
    try {
      const result = await audioRecorderPlayer.stopRecorder();
      setIsRecording(false);
      const audioFile = {
        uri: result,
        type: 'audio/mp4',
        name: 'sos_audio.mp4',
      };
      await AsyncStorage.setItem('audioFile', JSON.stringify(audioFile));
      sendMsg();
      alertMessagePopUp('Recording saved successfully!', alertMessageType.SUCCESS.code);
    } catch (error) {
      console.error('Error stopping recording:', error);
    }
  };

  const playRecording = async () => {
    try {
      const audioData = await AsyncStorage.getItem('audioFile');
      
      if (!audioData) {
        alert('No audio file found. Please record first.');
        return;
      }
      const { uri } = JSON.parse(audioData);
      await audioRecorderPlayer.startPlayer(uri);
    } catch (error) {
      console.error('Error playing audio:', error);
    }
  };
  
  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#FFD700', '#FF4500']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}>
        <Image
          source={{ uri: 'https://via.placeholder.com/50' }}
          style={styles.logo}
        />
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerText}>WOMEN SAFETY APP</Text>
        </View>
        <Image
          source={{ uri: 'https://via.placeholder.com/50' }}
          style={styles.logo}
        />
      </LinearGradient>

      {/* SOS Button with Animated Circular Effect */}
      <View style={styles.main}>
        <TouchableOpacity
          style={styles.cornerButton}
          onPress={() => Linking.openURL('tel:100')}>
          <Image
            source={require('../../assets/img/100.jpg')}
            style={styles.icon}
          />
          <Text style={styles.cornerText}>Dial-100</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cornerButtonRight}
          onPress={() => Linking.openURL('tel:101')}>
          <Image
            source={require('../../assets/img/101.png')}
            style={styles.icon}
          />
          <Text style={styles.cornerText}>Dial-101</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cornerButtonBottom}
          onPress={() => Linking.openURL('tel:108')}>
          <Image
            source={require('../../assets/img/108.png')}
            style={styles.icon}
          />
          <Text style={styles.cornerText}>Dial-108</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cornerButtonBottomRight}
          onPress={handleSOSClick}>
          <Image
            source={require('../../assets/img/emergency.png')}
            style={styles.icon}
          />
          <Text style={styles.cornerText}>Emergency Contacts</Text>
        </TouchableOpacity>

        {/* Animated Circular Effect */}
        <Animated.View
          style={[
            styles.circularEffect,
            {
              borderColor: borderColor,
              transform: [{ scale: scale1 }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.circularEffect,
            {
              borderColor: borderColor,
              transform: [{ scale: scale2 }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.circularEffect,
            {
              borderColor: borderColor,
              transform: [{ scale: scale3 }],
            },
          ]}
        />
        <TouchableOpacity onPress={handleSOSClick}>
          <View style={styles.sosButton}>
            <Text style={styles.sosText}>SOS</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Modal */}
      <Modal visible={isModalVisible} transparent animationType="fade">
        <Animated.View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: 'rgba(0,0,0,0.7)',
            opacity: fadeAnim,
          }}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>⚠️ SOS Alert!</Text>

            {/* Countdown Timer */}
            {!isRecording && (
              <>
                <Text style={styles.modalCountdown}>{countdown}</Text>
                <Text style={styles.modalText}>
                  Message will be sent in {countdown} seconds...
                </Text>
              </>
            )}

            {/* Recording UI */}
            {isRecording && (
              <View style={styles.recordingContainer}>
                <View style={styles.recordingIndicator} />
                <Text style={styles.recordingText}>Recording in Progress...</Text>
              </View>
            )}

            {/* Start/Stop Recording Button */}
            <TouchableOpacity
              style={[styles.recordButton, isRecording && styles.stopButton]}
              onPress={isRecording ? stopRecording : startRecording}>
              <Text style={styles.recordButtonText}>
                {isRecording ? '🛑 Stop Recording' : '🎤 Start Recording'}
              </Text>
            </TouchableOpacity>

            {/* Cancel Button */}
            <TouchableOpacity
              onPress={handleCancel}
              style={styles.modalButtonContainer}>
              <Text style={styles.modalButton}>Cancel ❌</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      <AlertMessage message={alertMessage} messageType={alertType} />
      {/* Loader */}
      <Modal visible={loader} transparent>
        <Loader />
      </Modal>
      <Button title="Play Recording" onPress={playRecording} />

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    height: 120,
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    paddingHorizontal: 10,
  },
  headerTextContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF4500',
  },
  logo: {
    width: 50,
    height: 50,
  },
  main: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circularEffect: {
    position: 'absolute',
    width: 250,
    height: 250,
    borderRadius: 125,
    borderWidth: 80,
    opacity: 0.4,
  },
  sosButton: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#FF4D4D',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  sosText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.white,
  },
  cornerButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    alignItems: 'center',
    width: 160,
    height: 160,
    borderWidth: 3,
    borderColor: Colors.black,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 10,
  },
  cornerButtonRight: {
    position: 'absolute',
    top: 50,
    right: 20,
    alignItems: 'center',
    width: 160,
    height: 160,
    borderWidth: 3,
    borderColor: Colors.black,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 10,
  },
  cornerButtonBottom: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    alignItems: 'center',
    width: 160,
    height: 160,
    borderWidth: 3,
    borderColor: Colors.black,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 10,
  },
  cornerButtonBottomRight: {
    position: 'absolute',
    bottom: 50,
    right: 20,
    alignItems: 'center',
    width: 160,
    height: 160,
    borderWidth: 3,
    borderColor: Colors.black,
    backgroundColor: 'transparent',
    borderRadius: 20,
    justifyContent: 'center',
    padding: 10,
  },
  icon: {
    width: 100,
    height: 100,
    marginBottom: 10,
  },
  cornerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
  },
  modalContainer: {
    width: '80%',
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'red',
    marginBottom: 10,
  },
  modalCountdown: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  modalText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 20,
  },
  recordButton: {
    backgroundColor: '#007bff',
    paddingVertical: 12,
    paddingHorizontal: 25,
    borderRadius: 8,
    marginTop: 10,
  },
  stopButton: {
    backgroundColor: '#d9534f', // Red color when recording
  },
  recordButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalButtonContainer: {
    marginTop: 15,
  },
  modalButton: {
    fontSize: 18,
    color: 'red',
    fontWeight: 'bold',
  },
  recordingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  recordingIndicator: {
    width: 15,
    height: 15,
    borderRadius: 15 / 2,
    backgroundColor: 'red',
    marginRight: 10,
    animation: 'blink-animation 1s infinite',
  },
  recordingText: {
    fontSize: 18,
    color: '#d9534f',
    fontWeight: 'bold',
  },
});
