/**
 * Audio Loader for AWS S3 Integration
 * This script loads audio files from S3 using pre-signed URLs
 */

// Configuration: Map track names to S3 keys
const TRACK_CONFIG = {
    'wanna-fall-in-love': {
        s3Key: 'music/wanna-fall-in-love.mp3',
        title: 'Wanna Fall In Love (Indie Pop)'
    },
    'track-2': {
        s3Key: 'music/track-2.mp3',
        title: 'Track Title 2'
    },
    'track-3': {
        s3Key: 'music/track-3.mp3',
        title: 'Track Title 3'
    },
    'track-4': {
        s3Key: 'music/track-4.mp3',
        title: 'Track Title 4'
    }
};

// API endpoint for getting pre-signed URLs
// Replace with your actual API endpoint (Lambda function URL, API Gateway, etc.)
const API_ENDPOINT = 'https://your-api-endpoint.amazonaws.com/get-audio-url';

/**
 * Fetch pre-signed URL from backend API
 * @param {string} s3Key - The S3 object key
 * @returns {Promise<string>} Pre-signed URL
 */
async function getPresignedUrl(s3Key) {
    try {
        const response = await fetch(`${API_ENDPOINT}?key=${encodeURIComponent(s3Key)}`);
        
        if (!response.ok) {
            throw new Error(`Failed to get pre-signed URL: ${response.statusText}`);
        }
        
        const data = await response.json();
        return data.url;
    } catch (error) {
        console.error('Error fetching pre-signed URL:', error);
        throw error;
    }
}

/**
 * Initialize audio players with S3 URLs
 */
async function initializeAudioPlayers() {
    const audioPlayers = document.querySelectorAll('audio[data-track-id]');
    
    for (const audio of audioPlayers) {
        const trackId = audio.getAttribute('data-track-id');
        const trackConfig = TRACK_CONFIG[trackId];
        
        if (!trackConfig) {
            console.warn(`No configuration found for track: ${trackId}`);
            continue;
        }
        
        try {
            // Get pre-signed URL from backend
            const presignedUrl = await getPresignedUrl(trackConfig.s3Key);
            
            // Update audio source
            const source = audio.querySelector('source');
            if (source) {
                source.src = presignedUrl;
                audio.load(); // Reload the audio element
            } else {
                // Create source element if it doesn't exist
                const newSource = document.createElement('source');
                newSource.src = presignedUrl;
                newSource.type = 'audio/mpeg';
                audio.appendChild(newSource);
                audio.load();
            }
        } catch (error) {
            console.error(`Failed to load audio for ${trackId}:`, error);
            // Optionally show an error message to the user
            audio.parentElement.innerHTML += '<p style="color: red; font-size: 0.9rem;">Failed to load audio. Please try again later.</p>';
        }
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAudioPlayers);
} else {
    initializeAudioPlayers();
}

