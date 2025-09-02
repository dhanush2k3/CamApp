import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from 'react-native-vision-camera';
import Slider from '@react-native-community/slider';
import RNFS from 'react-native-fs';

const CameraScreen = () => {
  const camera = useRef<Camera>(null);
  const { hasPermission, requestPermission } = useCameraPermission();

  const [cameraType, setCameraType] = useState<'front' | 'back'>('back');
  const [flash, setFlash] = useState<'off' | 'on' | 'auto'>('off');
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const device = useCameraDevice(cameraType);
  const minZoom = device?.minZoom ?? 1;
  const maxZoom = device?.maxZoom ?? 1;
  const [zoom, setZoom] = useState(minZoom);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission]);

  const requestStoragePermission = async () => {
    if (Platform.OS === 'android') {
      if (Platform.Version >= 33) {
        const videoPermission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
          {
            title: 'Video Permission',
            message: 'App needs access to save videos.',
            buttonPositive: 'OK',
          },
        );
        return videoPermission === PermissionsAndroid.RESULTS.GRANTED;
      } else {
        const writePermission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission',
            message: 'App needs access to save files.',
            buttonPositive: 'OK',
          },
        );
        return writePermission === PermissionsAndroid.RESULTS.GRANTED;
      }
    }
    return true;
  };

  const toggleCamera = () => {
    setCameraType(prev => (prev === 'back' ? 'front' : 'back'));
  };

  const toggleFlash = () => {
    setFlash(prev => (prev === 'off' ? 'on' : prev === 'on' ? 'auto' : 'off'));
  };

  const takePhoto = async () => {
    if (!camera.current) return;

    try {
      const granted = await requestStoragePermission();
      if (!granted) {
        Alert.alert('Permission Denied', 'Cannot save photo.');
        return;
      }

      const photo = await camera.current.takePhoto({
        flash: cameraType === 'back' ? flash : 'off',
      });

      const tempPath = photo.path;
      const fileName = `photo-${Date.now()}.jpg`;
      const destPath = `${RNFS.PicturesDirectoryPath}/${fileName}`;

      if (!(await RNFS.exists(RNFS.PicturesDirectoryPath))) {
        await RNFS.mkdir(RNFS.PicturesDirectoryPath);
      }

      await RNFS.moveFile(tempPath, destPath);
      setPhotoPath(`file://${destPath}`);

      console.log('✅ Photo saved to:', destPath);
      Alert.alert('Photo Saved', 'Saved to Pictures folder!');
    } catch (err) {
      console.error('❌ Failed to save photo:', err);
      Alert.alert('Error', 'Photo saving failed');
    }
  };

  const startRecording = async () => {
    if (!camera.current) return;

    try {
      const granted = await requestStoragePermission();
      if (!granted) {
        Alert.alert('Permission Denied', 'Cannot save video.');
        return;
      }

      setIsRecording(true);

      await camera.current.startRecording({
        flash: flash === 'auto' ? 'off' : flash,
        onRecordingFinished: async video => {
          const tempPath = video.path;
          const fileName = `video-${Date.now()}.mp4`;
          const folderPath = `${RNFS.ExternalStorageDirectoryPath}/DCIM/Camera`;
          if (!(await RNFS.exists(folderPath))) {
            await RNFS.mkdir(folderPath);
          }
          const destPath = `${folderPath}/${fileName}`;
          await RNFS.moveFile(tempPath, destPath);
          setPhotoPath(`file://${destPath}`);

          setIsRecording(false);
          console.log('🎥 Video saved to:', destPath);
          Alert.alert('Video Saved', 'Saved to Movies folder!');
        },
        onRecordingError: err => {
          console.error('❌ Recording error:', err);
          setIsRecording(false);
          Alert.alert('Error', 'Recording failed');
        },
      });
    } catch (err) {
      console.error('❌ Failed to start recording:', err);
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    if (!camera.current) return;
    await camera.current.stopRecording();
  };

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>Camera permission required</Text>
        <TouchableOpacity onPress={requestPermission} style={styles.button}>
          <Text style={styles.buttonText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>No camera device found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera
        ref={camera}
        style={styles.camera}
        device={device}
        isActive={isActive}
        photo={true}
        video={true}
        audio={true}
        enableZoomGesture
        zoom={zoom}
      />

      {photoPath && (
        <View style={styles.previewContainer}>
          <Text style={styles.previewText}>Preview:</Text>
          <Image source={{ uri: photoPath }} style={styles.previewImage} />
        </View>
      )}

      <View style={styles.controls}>
        <Slider
          style={{ width: 200 }}
          minimumValue={minZoom}
          maximumValue={maxZoom}
          value={zoom}
          onValueChange={setZoom}
          minimumTrackTintColor="#fff"
          maximumTrackTintColor="#000"
        />

        <TouchableOpacity style={styles.flashButton} onPress={toggleFlash}>
          <Text style={styles.flashText}>⚡ {flash}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.captureButton,
            { backgroundColor: isRecording ? 'red' : 'white' },
          ]}
          onPress={takePhoto}
          onLongPress={startRecording}
          onPressOut={stopRecording}
        >
          <Text style={styles.captureText}>{isRecording ? '⏺️' : '📸'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.switchButton} onPress={toggleCamera}>
          <Text style={styles.switchText}>🔄</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'black' },
  camera: { flex: 1 },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  captureText: { fontSize: 32 },
  text: {
    color: 'white',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
  },
  buttonText: { color: 'white', fontWeight: 'bold' },
  switchButton: {
    position: 'absolute',
    top: -60,
    right: 30,
    backgroundColor: '#fff',
    borderRadius: 30,
    padding: 10,
  },
  switchText: { fontSize: 20 },
  flashButton: {
    position: 'absolute',
    top: -60,
    left: 30,
    backgroundColor: '#fff',
    borderRadius: 30,
    padding: 10,
  },
  flashText: { fontSize: 16, fontWeight: 'bold' },
  previewContainer: {
    position: 'absolute',
    bottom: 10,
    left: 20,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
    padding: 8,
    alignItems: 'center',
  },
  previewText: { color: 'white', fontSize: 12, marginBottom: 4 },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
});

export default CameraScreen;
