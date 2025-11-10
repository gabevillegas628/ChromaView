import React, { useMemo, useState, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';

const CHANNEL_COLORS = {
  A: '#10B981', // Green
  T: '#EF4444', // Red
  G: '#000000', // Black
  C: '#0000FF', // Blue
};

const ChromatogramCanvas = ({ data }) => {
  const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

  // Calculate canvas height based on screen size
  // In landscape (width > height), use more of the available height
  const isLandscape = screenWidth > screenHeight;
  const canvasHeight = isLandscape ? screenHeight * 0.7 : Math.min(screenHeight * 0.5, 400);

  // Pixels per base - higher = more zoomed in
  const [pixelsPerBase, setPixelsPerBase] = useState(10);

  // Track scroll position with ref (doesn't trigger re-render)
  const scrollXRef = useRef(0);

  // Track stable scroll position (only updates when crossing region boundaries)
  const [stableScrollX, setStableScrollX] = useState(0);

  // RAF for smooth updates
  const rafRef = useRef(null);

  if (!data || !data.traces || !data.baseCalls) {
    return (
      <View style={styles.container}>
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>No chromatogram data</Text>
        </View>
      </View>
    );
  }

  const { traces, baseCalls, quality, peakLocations } = data;

  // Calculate trace dimensions
  const traceLengths = Object.values(traces).map(t => t.length);
  const maxTraceLength = Math.max(...traceLengths);
  
  if (maxTraceLength === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.placeholder}>
          <Text style={styles.placeholderText}>No trace data available</Text>
        </View>
      </View>
    );
  }

  // Calculate canvas width based on number of bases and pixels per base
  const numBases = baseCalls.length;
  const canvasWidth = numBases * pixelsPerBase;

  // Calculate visible viewport based on stable scroll position
  // Large buffer prevents re-renders during smooth scrolling
  const bufferWidth = screenWidth * 2; // Render 2 screens on each side
  const viewportStart = Math.max(0, stableScrollX - bufferWidth);
  const viewportEnd = Math.min(canvasWidth, stableScrollX + screenWidth + bufferWidth);
  const viewportWidth = viewportEnd - viewportStart;

  // Convert viewport pixels to trace data indices
  const startTraceIndex = Math.floor((viewportStart / canvasWidth) * maxTraceLength);
  const endTraceIndex = Math.ceil((viewportEnd / canvasWidth) * maxTraceLength);

  // Find max value for normalization
  let maxValue = 0;
  Object.values(traces).forEach(trace => {
    trace.forEach(val => {
      maxValue = Math.max(maxValue, val);
    });
  });
  if (maxValue === 0) maxValue = 1;

  // Create SVG path data for each channel (viewport-optimized)
  const createTracePath = (traceData, channelName) => {
    if (!traceData || traceData.length === 0) {
      return null;
    }

    // Scale trace dimensions based on canvas height
    const traceHeight = canvasHeight * 0.65; // 65% of canvas for trace peaks
    const baselineY = canvasHeight * 0.83;   // Baseline at 83% down

    // Only process visible trace data range
    const visibleTraceData = traceData.slice(startTraceIndex, endTraceIndex);

    // Build SVG path string for visible portion only
    let pathData = '';

    for (let i = 0; i < visibleTraceData.length; i++) {
      const actualIndex = startTraceIndex + i;
      const value = visibleTraceData[i];

      // Calculate x position in full canvas, then make it relative to viewport
      const xInCanvas = (actualIndex / maxTraceLength) * canvasWidth;
      const x = xInCanvas - viewportStart;

      const normalizedValue = (value / maxValue) * traceHeight;
      const y = baselineY - normalizedValue;

      if (i === 0) {
        pathData += `M ${x} ${y} `;
      } else {
        pathData += `L ${x} ${y} `;
      }
    }

    return {
      pathData,
      color: CHANNEL_COLORS[channelName],
      name: channelName
    };
  };

  const tracePaths = useMemo(() => {
    const paths = [
      createTracePath(traces.A, 'A'),
      createTracePath(traces.T, 'T'),
      createTracePath(traces.G, 'G'),
      createTracePath(traces.C, 'C'),
    ].filter(p => p !== null);

    return paths;
  }, [traces, maxValue, canvasWidth, maxTraceLength, startTraceIndex, endTraceIndex, viewportStart]);

  // Smart scroll handler - only updates state when scrolled far from stable position
  const handleScroll = useCallback((event) => {
    const currentScrollX = event.nativeEvent.contentOffset.x;
    scrollXRef.current = currentScrollX;

    // Cancel any pending RAF
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    // Use RAF for smooth updates
    rafRef.current = requestAnimationFrame(() => {
      // Only update state if scrolled more than 1 screen width from stable position
      // This prevents re-renders during smooth scrolling
      const updateThreshold = screenWidth;
      const scrollDelta = Math.abs(currentScrollX - stableScrollX);

      if (scrollDelta > updateThreshold) {
        setStableScrollX(currentScrollX);
      }
    });
  }, [screenWidth, stableScrollX]);

  // Zoom functions
  const zoomIn = () => {
    setPixelsPerBase(prev => Math.min(prev + 2, 100)); // Increased max zoom with viewport rendering
  };

  const zoomOut = () => {
    setPixelsPerBase(prev => Math.max(prev - 2, 2));
  };

  const resetZoom = () => {
    setPixelsPerBase(10);
  };

  return (
    <View style={styles.container}>
      {/* Zoom Controls */}
      <View style={styles.zoomControls}>
        <Text style={styles.zoomLabel}>Zoom: {pixelsPerBase}px/base</Text>
        <View style={styles.zoomButtons}>
          <Text style={styles.zoomButton} onPress={zoomOut}>−</Text>
          <Text style={styles.zoomButton} onPress={resetZoom}>Reset</Text>
          <Text style={styles.zoomButton} onPress={zoomIn}>+</Text>
        </View>
      </View>

      {/* Scrollable Canvas */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        style={styles.scrollView}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Full-width spacer to maintain scroll area */}
        <View style={{ width: canvasWidth, height: canvasHeight, backgroundColor: '#FAFAFA' }}>
          {/* Viewport-sized SVG positioned at scroll offset */}
          <View style={{ position: 'absolute', left: viewportStart, top: 0 }}>
            <Svg width={viewportWidth} height={canvasHeight}>
              {/* Draw baseline */}
              <Line
                x1={0}
                y1={canvasHeight * 0.83}
                x2={viewportWidth}
                y2={canvasHeight * 0.83}
                stroke="#000000"
                strokeWidth={2}
              />

              {/* Draw traces */}
              {tracePaths.map((tracePath, index) => (
                <Path
                  key={`trace-${tracePath.name}-${index}`}
                  d={tracePath.pathData}
                  stroke={tracePath.color}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              ))}
            </Svg>
          </View>

          {/* Base calls overlay */}
          <View style={[styles.baseCallsContainer, { width: canvasWidth }]}>
            {baseCalls.map((base, i) => {
              const peakPosition = peakLocations?.[i] ?? (i * maxTraceLength / baseCalls.length);
              const x = (peakPosition / maxTraceLength) * canvasWidth;

              // Only render base calls within the visible viewport
              if (x < viewportStart - 50 || x > viewportEnd + 50) {
                return null;
              }

              return (
                <View
                  key={i}
                  style={[
                    styles.baseCall,
                    {
                      left: x - 10,
                      backgroundColor: base === 'N' ? 'rgba(255, 0, 0, 0.2)' : 'transparent',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.baseText,
                      {
                        color: CHANNEL_COLORS[base] || '#666',
                        fontSize: Math.min(14, pixelsPerBase * 1.5),
                      },
                    ]}
                  >
                    {base}
                  </Text>
                  {/* Quality bar */}
                  {quality[i] && (
                    <View
                      style={[
                        styles.qualityBar,
                        {
                          height: (quality[i] / 60) * 12,
                          marginTop: canvasHeight * 0.83 - 10, // Baseline - top offset
                          backgroundColor: quality[i] >= 20 ? CHANNEL_COLORS[base] || '#CCC' : '#CCC',
                        },
                      ]}
                    />
                  )}
                </View>
              );
            })}

            {/* Position markers - every 10 bases */}
            {baseCalls.map((_, i) => {
              // Only show every 10th position
              if ((i + 1) % 10 !== 0) return null;

              const peakPosition = peakLocations?.[i] ?? (i * maxTraceLength / baseCalls.length);
              const x = (peakPosition / maxTraceLength) * canvasWidth;

              // Only render markers within the visible viewport
              if (x < viewportStart - 50 || x > viewportEnd + 50) {
                return null;
              }

              return (
                <View
                  key={`pos-${i}`}
                  style={[
                    styles.positionMarker,
                    {
                      left: x - 15,
                      top: canvasHeight - 25, // Fixed position at bottom
                    },
                  ]}
                >
                  {/* Tick mark */}
                  <View style={styles.tickMark} />
                  {/* Position number */}
                  <Text style={styles.positionText}>
                    {i + 1}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  placeholderText: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  zoomControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  zoomLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  zoomButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  zoomButton: {
    fontSize: 18,
    color: '#4F46E5',
    fontWeight: 'bold',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  scrollView: {
    flex: 1,
  },
  baseCallsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: 300,
  },
  baseCall: {
    position: 'absolute',
    top: 10,
    width: 20,
    alignItems: 'center',
  },
  baseText: {
    fontWeight: 'bold',
    fontFamily: 'monospace',
  },
  positionMarker: {
    position: 'absolute',
    alignItems: 'center',
    width: 30,
  },
  tickMark: {
    width: 1,
    height: 6,
    backgroundColor: '#6B7280',
    marginBottom: 2,
  },
  positionText: {
    fontFamily: 'monospace',
    fontSize: 12,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
  },
  qualityBar: {
    width: 4,
    borderRadius: 2,
  },
});

export default ChromatogramCanvas;