/**
 * Audio Loader for AWS S3 Integration
 * This script loads audio files from S3 using pre-signed URLs
 */

// Configuration: Map track names to S3 keys
const TRACK_CONFIG = {
    'wanna-fall-in-love': {
        s3Key: 'music/wanna-fall-in-love-vocal.wav',
        title: 'Wanna Fall In Love (Indie Pop)'
    },
    'long-way-home': {
        s3Key: 'music/long-way-home-vocal.wav',
        title: 'Long Way Home (Indie Rock)'
    }
};

// API endpoint for getting pre-signed URLs
// Using Vercel serverless function
const API_ENDPOINT = '/api/get-audio-url';

/**
 * Fetch pre-signed URL from backend API
 * @param {string} s3Key - The S3 object key
 * @returns {Promise<string>} Pre-signed URL
 */
async function getPresignedUrl(s3Key) {
    try {
        const url = `${API_ENDPOINT}?key=${encodeURIComponent(s3Key)}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            // Try to get error details from response
            let errorMessage = `Failed to get pre-signed URL: ${response.statusText}`;
            try {
                const errorData = await response.json();
                errorMessage = errorData.error || errorMessage;
                if (errorData.message) {
                    errorMessage += ` - ${errorData.message}`;
                }
            } catch (e) {
                // If response isn't JSON, use status text
            }
            throw new Error(errorMessage);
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
                // Update MIME type based on file extension
                const fileExtension = trackConfig.s3Key.split('.').pop().toLowerCase();
                source.type = fileExtension === 'wav' ? 'audio/wav' : 'audio/mpeg';
                audio.load(); // Reload the audio element
            } else {
                // Create source element if it doesn't exist
                const newSource = document.createElement('source');
                newSource.src = presignedUrl;
                // Detect file type from URL or use wav as default
                const fileExtension = trackConfig.s3Key.split('.').pop().toLowerCase();
                newSource.type = fileExtension === 'wav' ? 'audio/wav' : 'audio/mpeg';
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

