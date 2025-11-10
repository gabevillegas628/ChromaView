/**
 * SCF File Parser
 * 
 * Parses binary SCF files (Standard Chromatogram Format)
 * Format specification: http://staden.sourceforge.net/manual/formats_unix_2.html
 */

// Smoothing function to reduce noise
const smoothData = (data, windowSize = 7) => {
  const smoothed = [...data];
  const halfWindow = Math.floor(windowSize / 2);

  for (let i = halfWindow; i < data.length - halfWindow; i++) {
    let sum = 0;
    let weightSum = 0;

    // Apply Gaussian-like weighting for better smoothing
    for (let j = -halfWindow; j <= halfWindow; j++) {
      const weight = Math.exp(-(j * j) / (2 * (halfWindow / 2) * (halfWindow / 2)));
      sum += data[i + j] * weight;
      weightSum += weight;
    }
    smoothed[i] = sum / weightSum;
  }

  return smoothed;
};

export const parseSCF = (base64Data, fileName = '') => {
  try {
    console.log('Starting SCF parsing...');
    
    // Convert base64 to binary
    const binaryString = atob(base64Data);
    const uint8Array = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      uint8Array[i] = binaryString.charCodeAt(i);
    }

    // SCF files start with ".scf" signature (2E 73 63 66)
    if (uint8Array[0] !== 0x2E || uint8Array[1] !== 0x73 ||
      uint8Array[2] !== 0x63 || uint8Array[3] !== 0x66) {
      throw new Error('Not a valid SCF file - missing .scf signature');
    }

    // Create DataView for reading binary data
    const dataView = new DataView(uint8Array.buffer);

    // SCF header structure (starting at byte 0)
    const samples = dataView.getUint32(4, false); // Number of sample points
    const samplesOffset = dataView.getUint32(8, false); // Offset to sample data
    const bases = dataView.getUint32(12, false); // Number of bases
    const basesOffset = dataView.getUint32(24, false); // Offset to base data
    const version = new TextDecoder().decode(uint8Array.slice(36, 40)); // Version string
    const sampleSize = dataView.getUint32(40, false); // Sample size (1 or 2 bytes)

    console.log(`SCF file: ${samples} samples, ${bases} bases, version ${version}`);

    // Validate header values
    if (samples === 0 || bases === 0) {
      throw new Error('Invalid SCF file - no samples or bases found');
    }

    console.log('SCF Header Details:', {
      samples,
      samplesOffset,
      bases,
      basesOffset,
      sampleSize,
      version: version.replace(/\0/g, ''), // Remove null bytes
    });

    // Read trace data (samples)
    const traces = { A: [], T: [], G: [], C: [] };
    const channels = ['A', 'C', 'G', 'T']; // SCF standard order

    // SCF stores 4 channels of sample data
    for (let channel = 0; channel < 4; channel++) {
      const channelName = channels[channel];
      const channelOffset = samplesOffset + (channel * samples * sampleSize);

      for (let i = 0; i < samples; i++) {
        const sampleOffset = channelOffset + (i * sampleSize);
        let value;

        if (sampleSize === 1) {
          // 8-bit samples
          value = uint8Array[sampleOffset];
        } else if (sampleSize === 2) {
          // 16-bit samples (big-endian)
          value = dataView.getUint16(sampleOffset, false);
        } else {
          throw new Error(`Unsupported sample size: ${sampleSize}`);
        }

        traces[channelName].push(value);
      }

      console.log(`Loaded ${traces[channelName].length} trace points for channel ${channelName}`);
    }

    // Apply smoothing to SCF traces
    console.log('Applying smoothing to SCF traces...');
    traces.A = smoothData(traces.A, 3);
    traces.C = smoothData(traces.C, 3);
    traces.G = smoothData(traces.G, 3);
    traces.T = smoothData(traces.T, 3);

    // Read base call data
    const baseCalls = [];
    const quality = [];
    const peakLocations = [];

    // Each base entry is 12 bytes in SCF format
    const baseEntrySize = 12;

    for (let i = 0; i < bases; i++) {
      const baseOffset = basesOffset + (i * baseEntrySize);

      if (baseOffset + baseEntrySize > uint8Array.length) {
        console.warn(`Base ${i} extends beyond file length, stopping at ${baseCalls.length} bases`);
        break;
      }

      try {
        // For this SCF variant, use estimated peak positions
        const estimatedPeak = Math.floor((i / bases) * samples);
        peakLocations.push(estimatedPeak);

        // Read probability values
        const probA = uint8Array[baseOffset + 4] || 0;
        const probC = uint8Array[baseOffset + 5] || 0;
        const probG = uint8Array[baseOffset + 6] || 0;
        const probT = uint8Array[baseOffset + 7] || 0;

        // Base call determination
        const rawByteValue = uint8Array[baseOffset + 8];
        let baseCall = 'N';

        // Method 1: Try ASCII character at byte 8
        if (rawByteValue >= 65 && rawByteValue <= 90) {
          baseCall = String.fromCharCode(rawByteValue);
        } else if (rawByteValue >= 97 && rawByteValue <= 122) {
          baseCall = String.fromCharCode(rawByteValue).toUpperCase();
        } else {
          // Method 2: Derive from probability values
          const maxProb = Math.max(probA, probC, probG, probT);
          if (maxProb > 0) {
            if (probA === maxProb) {
              baseCall = 'A';
            } else if (probC === maxProb) {
              baseCall = 'C';
            } else if (probG === maxProb) {
              baseCall = 'G';
            } else if (probT === maxProb) {
              baseCall = 'T';
            }
          }

          // Method 3: Try other bytes if still 'N'
          if (baseCall === 'N' && maxProb === 0) {
            for (let j = 9; j < 12; j++) {
              const altByte = uint8Array[baseOffset + j];
              if (altByte >= 65 && altByte <= 90) {
                baseCall = String.fromCharCode(altByte);
                break;
              } else if (altByte >= 97 && altByte <= 122) {
                baseCall = String.fromCharCode(altByte).toUpperCase();
                break;
              }
            }
          }
        }

        // Final validation
        if (!/^[ATGCN]$/.test(baseCall)) {
          baseCall = 'N';
        }

        baseCalls.push(baseCall);

        // Calculate quality score
        const maxProb = Math.max(probA, probC, probG, probT);
        const qualityScore = maxProb > 0 ? Math.round((maxProb / 255) * 60) : 20;
        quality.push(qualityScore);

      } catch (error) {
        console.warn(`Error reading base ${i}:`, error);
        baseCalls.push('N');
        quality.push(20);
        peakLocations.push(Math.floor((i / bases) * samples));
      }
    }

    console.log(`Successfully read ${baseCalls.length} bases`);
    console.log('Base call distribution:', {
      A: baseCalls.filter(b => b === 'A').length,
      T: baseCalls.filter(b => b === 'T').length,
      G: baseCalls.filter(b => b === 'G').length,
      C: baseCalls.filter(b => b === 'C').length,
      N: baseCalls.filter(b => b === 'N').length
    });

    // Build sequence string  
    const sequence = baseCalls.join('');

    // Validate we have data
    if (Object.values(traces).every(trace => trace.length === 0)) {
      throw new Error('No trace data found in SCF file');
    }

    if (baseCalls.length === 0) {
      throw new Error('No base calls found in SCF file');
    }

    console.log(`Successfully parsed SCF: ${sequence.length} bases, ${samples} trace points`);

    return {
      sequence,
      traces,
      quality,
      baseCalls,
      peakLocations,
      fileName: fileName || 'parsed.scf',
      sequenceLength: baseCalls.length,
      fileFormat: 'SCF'
    };
  } catch (error) {
    console.error('Error parsing SCF:', error);
    throw new Error('Failed to parse SCF file: ' + error.message);
  }
};