import AsyncStorage from '@react-native-async-storage/async-storage';

const RECENT_FILES_KEY = '@chromaview_recent_files';
const MAX_RECENT_FILES = 10;

export const getRecentFiles = async () => {
  try {
    const json = await AsyncStorage.getItem(RECENT_FILES_KEY);
    return json ? JSON.parse(json) : [];
  } catch (error) {
    console.error('Error loading recent files:', error);
    return [];
  }
};

export const saveRecentFile = async (fileData) => {
  try {
    const recentFiles = await getRecentFiles();
    
    // Remove if already exists (to update to top)
    const filtered = recentFiles.filter(f => f.uri !== fileData.uri);
    
    // Add to beginning
    const updated = [
      {
        name: fileData.name,
        uri: fileData.uri,
        size: fileData.size,
        date: fileData.date,
      },
      ...filtered
    ].slice(0, MAX_RECENT_FILES); // Keep only last 10
    
    await AsyncStorage.setItem(RECENT_FILES_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('Error saving recent file:', error);
  }
};

export const clearRecentFiles = async () => {
  try {
    await AsyncStorage.removeItem(RECENT_FILES_KEY);
  } catch (error) {
    console.error('Error clearing recent files:', error);
  }
};
