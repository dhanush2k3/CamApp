import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { requestLocationPermission } from './permissions/requestLocationPermission';
import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
import { GOOGLE_API_KEY } from './assets/Apikey/api';

const MapScreen = () => {
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [marker, setMarker] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  useEffect(() => {
    (async () => {
      const granted = await requestLocationPermission();
      console.log('📡 Location permission granted?', granted);
      setHasLocationPermission(granted);
    })();
  }, []);
  console.log('🔑 Google API Key:', GOOGLE_API_KEY);
  return (
    <View style={styles.container}>
      <GooglePlacesAutocomplete
        placeholder="Search for a place"
        fetchDetails={true}
        predefinedPlaces={[]}
        textInputProps={{
          onChangeText: text => console.log('🔍 Input changed:', text),
          placeholderTextColor: '#888',
        }}
        enablePoweredByContainer={false}
        keyboardShouldPersistTaps="handled"
        onPress={(data, details = null) => {
          if (details && details.geometry && details.geometry.location) {
            const lat = details.geometry.location.lat;
            const lng = details.geometry.location.lng;
            setMarker({ latitude: lat, longitude: lng });
            console.log('🗺️ Selected Place:', data);
            console.log('🧭 Full Details:', details);
          } else {
            console.warn('❗ Place details not available. Try again.');
          }
        }}
        debounce={300}
        minLength={2}
        listViewDisplayed="auto"
        query={{
          key: GOOGLE_API_KEY,
          language: 'en',
          types: '(cities)',
        }}
        styles={{
          container: {
            position: 'absolute',
            top: 10,
            width: '100%',
            zIndex: 1,
            paddingHorizontal: 10,
          },
          textInput: {
            backgroundColor: '#fff',
            height: 44,
            borderRadius: 5,
            paddingHorizontal: 10,
            fontSize: 16,
          },
        }}
      />
      <StatusBar barStyle="dark-content" />
      <MapView
        style={styles.map}
        showsUserLocation={hasLocationPermission}
        showsMyLocationButton={true}
        showsCompass={true}
        toolbarEnabled={true}
        initialRegion={{
          latitude: 12.9716,
          longitude: 77.5946,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        onPress={event => {
          const { latitude, longitude } = event.nativeEvent.coordinate;
          setMarker({ latitude, longitude });
          console.log('📍 Tapped Coordinates:', latitude, longitude);
        }}
      >
        {/* Static Markers */}
        <Marker
          coordinate={{ latitude: 12.9716, longitude: 77.5946 }}
          title="Bangalore"
          description="Marker in Bangalore"
        />
        <Marker
          coordinate={{ latitude: 13.0827, longitude: 80.2707 }}
          title="Chennai"
          description="Capital of Tamil Nadu"
        />
        <Marker
          coordinate={{ latitude: 17.385, longitude: 78.4867 }}
          title="Hyderabad"
          description="City of Pearls"
        />

        {/* User tapped marker */}
        {marker && (
          <Marker coordinate={marker} title="You Pressed this Location" />
        )}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default MapScreen;
