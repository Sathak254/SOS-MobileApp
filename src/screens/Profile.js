import {useNavigation} from '@react-navigation/native';
import React, {useEffect, useState} from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Switch,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {Colors} from '../utilities/styles/GlobalStyles';
import {useAuth} from '../security/AuthContext';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Add AsyncStorage
import AlertMessage from '../shared/AlertMessage';
import Loader from '../shared/Loader';
import {alertMessageType} from '../utilities/enum/Enum';

export default function Profile() {
  const navigation = useNavigation();
  const authContext = useAuth();

  const [isGestureEnabled, setIsGestureEnabled] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [customMsg, setCustomMsg] = useState('');

  const toggleGestureSwitch = () => setIsGestureEnabled(prev => !prev);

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

  function logoutHandler() {
    authContext.logout();
    navigation.reset({
      index: 0,
      routes: [{name: 'Login'}],
    });
  }

  const handleCustomMsgChange = text => {
    setCustomMsg(text);
  };

  const handleSaveCustomMsg = async () => {
    if (customMsg) {
      if (customMsg.trim()) {
        await AsyncStorage.setItem('customEmergencyMsg', customMsg);
        setModalVisible(false);
      }
    } else {
      alertMessagePopUp(
        'Please enter Custom Emergency Msg!',
        alertMessageType.WARNING.code,
      );
    }
  };

  const setMsg =async ()=>{
   const msg = await AsyncStorage.getItem('customEmergencyMsg');
   setCustomMsg(msg);
  }

  useEffect(()=>{setMsg();},[])
  
  return (
    <View style={styles.container}>
      {/* Header Section */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.navigate('Home')}>
          <Icon name="arrow-back" size={30} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Personal Information</Text>
      </View>

      {/* Main Content */}
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity
          style={styles.option}
          onPress={() => navigation.navigate('PersonalInfo')}>
          <View style={styles.optionContent}>
            <Icon name="person" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>Personal Information</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.option}
          onPress={() => navigation.navigate('EmergencyContacts')}>
          <View style={styles.optionContent}>
            <Icon name="contacts" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>My Emergency Contacts</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.option}
          onPress={() => setModalVisible(true)}>
          <View style={styles.optionContent}>
            <Icon name="chat" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>Custom Msg</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.option}
          onPress={() => navigation.navigate('AudioList')}>
          <View style={styles.optionContent}>
            <Icon name="audiotrack" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>My Audio</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.option}>
          <View style={styles.optionContent}>
            <Icon name="gesture" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>Hand Gesture</Text>
          </View>
          <Switch
            trackColor={{false: '#767577', true: '#81b0ff'}}
            thumbColor={isGestureEnabled ? '#f5dd4b' : '#f4f3f4'}
            onValueChange={toggleGestureSwitch}
            value={isGestureEnabled}
          />
        </View>

        <TouchableOpacity style={styles.option} onPress={logoutHandler}>
          <View style={styles.optionContent}>
            <Icon name="logout" size={32} color="#000" style={styles.icon} />
            <Text style={styles.optionText}>Logout</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>

      {/* Footer Section */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>For any queries</Text>
        <Text style={styles.contactText}>9154880389</Text>
        <Text style={styles.contactText}>support@sauthrika.com</Text>
      </View>

      {/* Modal for Custom Msg */}
      {/* Modal for Custom Msg */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              Enter Custom Emergency Message
            </Text>
            <TextInput
              style={styles.textInput}
              value={customMsg}
              onChangeText={handleCustomMsgChange}
              placeholder="Enter message here"
              multiline
            />
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.buttonSave}
                onPress={handleSaveCustomMsg}>
                <Text style={styles.buttonText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.buttonCancel}
                onPress={() => setModalVisible(false)}>
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
          <AlertMessage message={alertMessage} messageType={alertType} />
        </View>
      </Modal>
      {/* loader */}
      <Modal visible={loader} transparent>
        <Loader />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    position: 'relative',
  },
  backButton: {
    position: 'absolute',
    left: 16,
  },
  headerText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
  },
  scrollContent: {
    paddingBottom: 80,
  },
  option: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 20,
  },
  optionText: {
    fontSize: 20,
    color: '#000',
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 10,
    backgroundColor: Colors.white,
    alignItems: 'center',
  },
  footerText: {
    padding: 5,
    fontSize: 16,
    color: '#555',
    marginBottom: 4,
    fontWeight: 'bold',
  },
  contactText: {
    padding: 5,
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.red,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  textInput: {
    width: '100%',
    height: 100,
    borderColor: '#ddd',
    borderWidth: 1,
    borderRadius: 5,
    padding: 10,
    marginBottom: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  buttonCancel: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: '#E4132C', // Change color as needed
    borderRadius: 5,
    alignItems: 'center',
    marginHorizontal: 5, // Space between buttons
  },
  buttonSave: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: 'green', // Change color as needed
    borderRadius: 5,
    alignItems: 'center',
    marginHorizontal: 5, // Space between buttons
  },
  buttonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
});
