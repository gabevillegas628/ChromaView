/**
 * Constants and configuration for ChromaView
 */

// Channel colors for chromatogram display
export const CHANNEL_COLORS = {
  A: '#10B981', // Green
  T: '#EF4444', // Red  
  G: '#000000', // Black
  C: '#0000FF', // Blue
};

// Theme colors
export const COLORS = {
  primary: '#4F46E5', // Indigo
  primaryDark: '#4338CA',
  primaryLight: '#818CF8',
  
  background: '#FFFFFF',
  backgroundSecondary: '#F9FAFB',
  backgroundTertiary: '#F3F4F6',
  
  text: '#1F2937',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  
  border: '#E5E7EB',
  
  success: '#10B981',
  error: '#EF4444',
  warning: '#F59E0B',
};

// App configuration
export const CONFIG = {
  maxRecentFiles: 10,
  defaultZoomLevel: 1,
  minZoomLevel: 0.5,
  maxZoomLevel: 10,
  qualityThreshold: 20, // Low quality bases below this threshold
};

// File type support
export const SUPPORTED_FILE_TYPES = {
  AB1: '.ab1',
  SCF: '.scf',
};

export const FILE_TYPE_LABELS = {
  AB1: 'Applied Biosystems',
  SCF: 'Standard Chromatogram Format',
};