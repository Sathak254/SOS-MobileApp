import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    FlatList,
    Image,
    StyleSheet,
    TouchableOpacity,
    Modal,
} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import { alertMessageType } from '../utilities/enum/Enum';
import AlertMessage from '../shared/AlertMessage';
import Loader from '../shared/Loader';

const audioRecorderPlayer = new AudioRecorderPlayer();

const AudioList = ({ navigation }) => {
    const [audioFile, setAudioFile] = useState(null);
    const [loader, setLoader] = useState(false);
    const [alertMessage, setAlertMessage] = useState({
        message: '',
        timestamp: Date.now(),
    });
    const [alertType, setAlertType] = useState('');

    const alertMessagePopUp = (message, messageType) => {
        setAlertMessage({ message, timestamp: new Date() });
        setAlertType(messageType);
    };

    useEffect(() => {
        getAudioFile();
    }, []);

    const getAudioFile = async () => {
        try {
            const audioData = await AsyncStorage.getItem('audioFile');
            if (audioData) {
                setAudioFile(JSON.parse(audioData)); // Parse the JSON before setting
            } else {
                alertMessagePopUp('No audio file found', alertMessageType.DANGER.code);
            }
        } catch (error) {
            console.error('Error fetching audio file:', error);
        }
    };

    const playRecording = async () => {
        try {
            if (!audioFile) {
                alertMessagePopUp('No audio file found. Please record first.', alertMessageType.DANGER.code);
                return;
            }
            await audioRecorderPlayer.startPlayer(audioFile.uri);
        } catch (error) {
            console.error('Error playing audio:', error);
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity onPress={playRecording} style={styles.audioRow}>
            <Image source={require('../assets/audioimg.png')} style={styles.avatar} />
            <View style={styles.audioInfo}>
                <Text style={styles.audioName}>{item.name}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Header with Back Icon */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()}>
                    <MaterialIcons name="arrow-back" size={28} color="black" />
                </TouchableOpacity>
                <Text style={styles.headerText}>My Audio</Text>
            </View>

            {/* Audio List */}
            {audioFile ? (
                <FlatList
                    data={[audioFile]}
                    keyExtractor={(item, index) => index.toString()}
                    renderItem={renderItem}
                />
            ) : (
                <Text style={styles.noAudioText}>No audio recorded yet</Text>
            )}

            <AlertMessage message={alertMessage} messageType={alertType} />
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
    noAudioText: {
        textAlign: 'center',
        fontSize: 18,
        color: '#999',
        marginTop: 20,
    },
    audioRow: {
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
    audioInfo: {
        flex: 1,
    },
    audioName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000',
    },
});

export default AudioList;
