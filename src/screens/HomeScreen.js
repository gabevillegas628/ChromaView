import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView,
  SafeAreaView 
} from 'react-native';
import { FileText, Upload, Clock } from 'lucide-react-native';
import * as DocumentPicker from 'expo-document-picker';
import { pickFile } from '../services/fileService';
import { getRecentFiles } from '../utils/storage';

const HomeScreen = ({ onFileSelected }) => {
  const [recentFiles, setRecentFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadRecentFiles();
  }, []);

  const loadRecentFiles = async () => {
    const files = await getRecentFiles();
    setRecentFiles(files);
  };

  const handlePickFile = async () => {
    setIsLoading(true);
    try {
      const fileData = await pickFile();
      if (fileData) {
        onFileSelected(fileData);
      }
    } catch (error) {
      console.error('Error picking file:', error);
      // TODO: Show error alert
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecentFilePress = (file) => {
    onFileSelected(file);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>ChromaView</Text>
        <Text style={styles.subtitle}>DNA Chromatogram Viewer</Text>
      </View>

      <View style={styles.content}>
        {/* Main Action Button */}
        <TouchableOpacity 
          style={styles.primaryButton}
          onPress={handlePickFile}
          disabled={isLoading}
        >
          <Upload size={32} color="#fff" />
          <Text style={styles.primaryButtonText}>
            {isLoading ? 'Loading...' : 'Open Chromatogram File'}
          </Text>
          <Text style={styles.primaryButtonSubtext}>
            AB1 or SCF format
          </Text>
        </TouchableOpacity>

        {/* Supported Formats */}
        <View style={styles.formatsContainer}>
          <FileText size={16} color="#666" />
          <Text style={styles.formatsText}>
            Supports AB1 and SCF files from Applied Biosystems and other sequencers
          </Text>
        </View>

        {/* Recent Files */}
        {recentFiles.length > 0 && (
          <View style={styles.recentSection}>
            <View style={styles.recentHeader}>
              <Clock size={20} color="#4F46E5" />
              <Text style={styles.recentTitle}>Recent Files</Text>
            </View>
            <ScrollView style={styles.recentList}>
              {recentFiles.map((file, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.recentItem}
                  onPress={() => handleRecentFilePress(file)}
                >
                  <FileText size={20} color="#4F46E5" />
                  <View style={styles.recentItemText}>
                    <Text style={styles.recentItemName}>{file.name}</Text>
                    <Text style={styles.recentItemDate}>
                      {new Date(file.date).toLocaleDateString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Made with ❤️ by Wildtype Systems
        </Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  primaryButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginTop: 12,
  },
  primaryButtonSubtext: {
    color: '#C7D2FE',
    fontSize: 14,
    marginTop: 4,
  },
  formatsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 24,
  },
  formatsText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  recentSection: {
    flex: 1,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  recentTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 8,
  },
  recentList: {
    flex: 1,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
  },
  recentItemText: {
    flex: 1,
    marginLeft: 12,
  },
  recentItemName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  recentItemDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});

export default HomeScreen;
