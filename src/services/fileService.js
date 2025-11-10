import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { saveRecentFile } from '../utils/storage';

export const pickFile = async () => {
  try {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['*/*'], // Accept all file types for now
      copyToCacheDirectory: true,
    });

    if (result.canceled) {
      return null;
    }

    const file = result.assets[0];
    
    // Validate file extension
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.ab1') && !fileName.endsWith('.scf')) {
      throw new Error('Please select an AB1 or SCF file');
    }

    // Read file as base64
    const fileContent = await FileSystem.readAsStringAsync(file.uri, {
      encoding: 'base64',
    });

    const fileData = {
      name: file.name,
      uri: file.uri,
      size: file.size,
      mimeType: file.mimeType,
      content: fileContent,
      date: new Date().toISOString(),
    };

    // Save to recent files
    await saveRecentFile(fileData);

    return fileData;
  } catch (error) {
    console.error('Error picking file:', error);
    throw error;
  }
};

export const readFileContent = async (uri) => {
  try {
    const content = await FileSystem.readAsStringAsync(uri, {
      encoding: 'base64',
    });
    return content;
  } catch (error) {
    console.error('Error reading file:', error);
    throw error;
  }
};