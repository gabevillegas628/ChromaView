import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';

const CHANNEL_COLORS = {
  A: '#10B981', // Green
  T: '#EF4444', // Red
  G: '#000000', // Black
  C: '#0000FF', // Blue
};

const ChannelControls = ({ channels, onToggle }) => {
  return (
    <View style={styles.container}>
      {Object.entries(channels).map(([channel, isActive]) => (
        <TouchableOpacity
          key={channel}
          style={[
            styles.channelButton,
            {
              backgroundColor: isActive ? CHANNEL_COLORS[channel] : '#E5E7EB',
              borderColor: CHANNEL_COLORS[channel],
            }
          ]}
          onPress={() => onToggle(channel)}
        >
          <Text style={[
            styles.channelText,
            { color: isActive ? '#fff' : '#9CA3AF' }
          ]}>
            {channel}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 8,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    justifyContent: 'space-around',
  },
  channelButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  channelText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ChannelControls;