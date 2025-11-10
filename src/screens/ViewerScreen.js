import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator
} from 'react-native';
import { ArrowLeft, Download, Maximize2 } from 'lucide-react-native';
import ChromatogramCanvas from '../components/ChromatogramCanvas';

const ViewerScreen = ({ fileData, onBack }) => {
  const [parsedData, setParsedData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    parseFile();
  }, [fileData]);

  const parseFile = async () => {
    setIsLoading(true);
    try {
      const fileName = fileData.name.toLowerCase();
      let parsed;
      
      if (fileName.endsWith('.ab1')) {
        console.log('Parsing AB1 file:', fileData.name);
        const { parseAB1 } = require('../utils/ab1Parser');
        parsed = parseAB1(fileData.content, fileData.name);
      } else if (fileName.endsWith('.scf')) {
        console.log('Parsing SCF file:', fileData.name);
        const { parseSCF } = require('../utils/scfParser');
        parsed = parseSCF(fileData.content, fileData.name);
      } else {
        throw new Error('Unsupported file format');
      }
      
      console.log('Parsed data:', {
        sequenceLength: parsed.sequence.length,
        traceLength: Object.values(parsed.traces)[0]?.length || 0,
        qualityLength: parsed.quality.length,
      });
      
      setParsedData(parsed);
      setIsLoading(false);
    } catch (error) {
      console.error('Error parsing file:', error);
      setIsLoading(false);
      // TODO: Show error alert
    }
  };

  const handleExport = () => {
    // TODO: Export to FASTA
    console.log('Export pressed');
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Parsing chromatogram...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {fileData?.name || 'Chromatogram'}
          </Text>
          <Text style={styles.headerSubtitle}>
            {parsedData?.sequence?.length || 0} bases
          </Text>
        </View>
        <TouchableOpacity onPress={handleExport} style={styles.exportButton}>
          <Download size={24} color="#4F46E5" />
        </TouchableOpacity>
      </View>

      {/* Chromatogram Display */}
      <View style={styles.viewerContainer}>
        {parsedData ? (
          <ChromatogramCanvas
            data={parsedData}
          />
        ) : (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Unable to load chromatogram</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 1,
  },
  exportButton: {
    padding: 8,
  },
  viewerContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
  },
});

export default ViewerScreen;