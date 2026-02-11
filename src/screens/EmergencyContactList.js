import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Button,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {Linking} from 'react-native';
import {
  addEmergencyContacts,
  deleteEmergencyContact,
  getEmergencyContactById,
  getEmergencyContacts,
  updateEmergencyContacts,
} from '../api/EmergencyContactApiService';
import {getUser} from '../utilities/constant/CommonMethod';
import {alertMessageType} from '../utilities/enum/Enum';
import AlertMessage from '../shared/AlertMessage';
import Loader from '../shared/Loader';

const EmergencyContactList = ({navigation}) => {
  const [menuVisible, setMenuVisible] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [newContact, setNewContact] = useState({
    id: '',
    name: '',
    contactNumber: '',
    appUserId: '',
    email:'',
  });
  const [contacts, setContacts] = useState([]);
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

  useEffect(() => {
    getEmergencyContactList();
  }, []);

  const getEmergencyContactList = async () => {
    try {
      setLoader(true);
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

  const toggleMenu = id => {
    setMenuVisible(menuVisible === id ? null : id);
  };

  const makeCall = contactNumber => {
    const phoneNumber = `tel:${contactNumber}`;
    Linking.openURL(phoneNumber).catch(err =>
      console.error('Error making call:', err),
    );
  };

  const renderItem = ({item}) => (
    <View style={styles.contactRow}>
      <Image source={require('../assets/profile.jpg')} style={styles.avatar} />
      <View style={styles.contactInfo}>
        <Text style={styles.contactName}>{item.name}</Text>
        <View style={styles.phoneRow}>
          <TouchableOpacity onPress={() => makeCall(item.contactNumber)}>
            <MaterialIcons
              name="phone"
              size={20}
              color="#4CAF50"
              style={styles.phoneIcon}
            />
          </TouchableOpacity>
          <Text style={styles.contactPhone}>{item.contactNumber}</Text>
        </View>
      </View>

      {/* Three Dots Menu */}
      <TouchableOpacity onPress={() => toggleMenu(item.id)}>
        <MaterialIcons name="more-vert" size={28} color="black" />
      </TouchableOpacity>

      {/* Menu Options */}
      {menuVisible === item.id && (
        <View style={styles.menu}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              setMenuVisible(null);
              getContactById(item.id); // Call API and open modal
            }}>
            <MaterialIcons name="edit" size={22} color="black" />
            <Text style={styles.menuText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => deleteContacts(item.id)}>
            <MaterialIcons name="delete" size={22} color="red" />
            <Text style={[styles.menuText, {color: 'red'}]}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const handleSubmit = async () => {
    if (newContact.name && newContact.contactNumber && newContact.email) {
      if (
        newContact.contactNumber.length > 10 ||
        newContact.contactNumber.length < 10
      ) {
        alertMessagePopUp(
          'Please enter valid phone number!',
          alertMessageType.WARNING.code,
        );
      } else {
        if (newContact.appUserId > 0) {
          updateContacts(newContact);
        } else {
          saveContacts(newContact);
        }
      }
    } else {
      alertMessagePopUp(
        'Please fill in all fields!',
        alertMessageType.WARNING.code,
      );
    }
  };

  const getContactById = async id => {
    try {
      setLoader(true);
      const res = await getEmergencyContactById(id);
      if (res.data.success) {
        setNewContact({
          id: res.data.data.id,
          name: res.data.data.name,
          appUserId: res.data.data.appUserId,
          contactNumber: res.data.data.contactNumber,
          email: res.data.data.email,
        });
        setModalVisible(true); // Open modal with pre-filled data
      }
    } catch (error) {
      console.error('Error fetching contacts:', error);
      alertMessagePopUp(
        'Failed to fetch emergency contacts!',
        alertMessageType.DANGER.code,
      );
    } finally {
      setLoader(false);
    }
  };

  const saveContacts = async contact => {
    try {
      setLoader(true);
      const user = await getUser();
      const updatedContact = {...contact, appUserId: user.id};
      const res = await addEmergencyContacts(updatedContact);
      if (res.data.success) {
        alertMessagePopUp(
          'Emergency contact added successfully!',
          alertMessageType.SUCCESS.code,
        );
        setNewContact({name: '', contactNumber: '',email:''});
        setModalVisible(false);
        await getEmergencyContactList();
      }
    } catch (error) {
      console.error('Error adding contacts:', error);
      alertMessagePopUp(
        'Failed to add emergency contacts!',
        alertMessageType.DANGER.code,
      );
    } finally {
      setLoader(false);
    }
  };

  const updateContacts = async contact => {
    try {
      setLoader(true);
      const res = await updateEmergencyContacts(contact);
      if (res.data.success) {
        alertMessagePopUp(
          'Emergency contact updated successfully!',
          alertMessageType.SUCCESS.code,
        );
        setNewContact({name: '', contactNumber: '',email:''});
        setModalVisible(false);
        await getEmergencyContactList();
      }
    } catch (error) {
      console.error('Error adding contacts:', error);
      alertMessagePopUp(
        'Failed to add emergency contacts!',
        alertMessageType.DANGER.code,
      );
    } finally {
      setLoader(false);
    }
  };

  const deleteContacts = async id => {
    try {
      setLoader(true);
      const res = await deleteEmergencyContact(id);
      if (res.data.success) {
        alertMessagePopUp(
          'Emergency contact deleted successfully!',
          alertMessageType.SUCCESS.code,
        );
        await getEmergencyContactList();
      }
    } catch (error) {
      console.error('Error adding contacts:', error);
      alertMessagePopUp(
        'Failed to add emergency contacts!',
        alertMessageType.DANGER.code,
      );
    } finally {
      setLoader(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header with Back Icon */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={28} color="black" />
        </TouchableOpacity>
        <Text style={styles.headerText}>Emergency Contacts</Text>
      </View>

      {/* Add New Contact Section */}
      <View style={styles.addContainer}>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            if (contacts.length >= 5) {
              alertMessagePopUp(
                'Maximum Contact Reached',
                alertMessageType.WARNING.code,
              );
            } else {
              setModalVisible(true);
            }
          }}>
          <MaterialIcons name="add" size={28} color="white" />
        </TouchableOpacity>
        <View>
          <Text style={styles.addText}>Add New</Text>
          <Text style={styles.maxContacts}>Max 5 contacts</Text>
        </View>
      </View>

      {/* Contact List */}
      <FlatList
        data={contacts}
        keyExtractor={item => item.id}
        renderItem={renderItem}
      />

      {/* Modal for Adding New Contact */}
      <Modal
        transparent={true}
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Add New Contact</Text>
            {/* Image Selection */}
            <TouchableOpacity>
              <Image
                source={newContact.image || require('../assets/profile.jpg')}
                style={styles.avatar}
              />
            </TouchableOpacity>
            <TextInput
              style={styles.inputField}
              placeholder="Name"
              value={newContact.name}
              onChangeText={text => setNewContact({...newContact, name: text})}
            />
            <TextInput
              style={styles.inputField}
              placeholder="Email"
              value={newContact.email}
              onChangeText={text => setNewContact({...newContact, email: text})}
            />
            <TextInput
              style={styles.inputField}
              placeholder="Phone Number"
              value={newContact.contactNumber}
              onChangeText={text =>
                setNewContact({...newContact, contactNumber: text})
              }
              keyboardType="phone-pad"
            />
            <View style={styles.modalButtons}>
              <Button title="Cancel" onPress={() => setModalVisible(false)} />
              <Button title="Save" onPress={handleSubmit} />
            </View>
          </View>
        </View>
      </Modal>
      <AlertMessage message={alertMessage} messageType={alertType} />
      {/* loader */}
      <Modal visible={loader} transparent>
        <Loader />
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F9F9',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginLeft: 15,
  },
  addContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  addButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E4132C',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  addText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#E4132C',
  },
  maxContacts: {
    fontSize: 14,
    color: '#999',
    marginTop: 3,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
  },
  phoneIcon: {
    marginRight: 8,
  },
  contactPhone: {
    fontSize: 16,
    color: '#000',
  },
  menu: {
    position: 'absolute',
    right: 10,
    top: 50,
    backgroundColor: '#fff',
    borderRadius: 5,
    elevation: 5,
    shadowOpacity: 0.1,
    paddingVertical: 5,
    width: 110,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  menuText: {
    marginLeft: 10,
    fontSize: 16,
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
    width: 300,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  inputField: {
    width: '100%',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    marginBottom: 15,
    padding: 10,
  },
  modalButtons: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default EmergencyContactList;
