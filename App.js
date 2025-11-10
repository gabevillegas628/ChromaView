import 'react-native-gesture-handler';
import React, { useState } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import HomeScreen from './src/screens/HomeScreen';
import ViewerScreen from './src/screens/ViewerScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('home');
  const [selectedFile, setSelectedFile] = useState(null);

  const navigateToViewer = (fileData) => {
    setSelectedFile(fileData);
    setCurrentScreen('viewer');
  };

  const navigateToHome = () => {
    setCurrentScreen('home');
    setSelectedFile(null);
  };

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        {currentScreen === 'home' ? (
          <HomeScreen onFileSelected={navigateToViewer} />
        ) : (
          <ViewerScreen 
            fileData={selectedFile} 
            onBack={navigateToHome} 
          />
        )}
      </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
});
