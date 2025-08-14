import { useState, useRef, useEffect } from 'react';
import { Mic, X, Send, StopCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const VoiceRecorder = ({ onAudioRecorded, onCancel }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPermissionDenied, setIsPermissionDenied] = useState(false);
  const [visualizerData, setVisualizerData] = useState([]);
  
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  
  // Format time in MM:SS format
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  // Start recording function
  const startRecording = async () => {
    try {
      // Reset state
      audioChunksRef.current = [];
      setRecordingTime(0);
      setVisualizerData([]);
      
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      // Set up audio context for visualizer
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      
      // Create media recorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      // Handle data available event
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      
      // Handle recording stop event
      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
        const audioUrl = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioUrl(audioUrl);
        
        // Stop all tracks in the stream
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      };
      
      // Start recording
      mediaRecorder.start();
      setIsRecording(true);
      
      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
      
      // Start visualizer
      updateVisualizer();
      
    } catch (error) {
      console.error('Error starting recording:', error);
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        setIsPermissionDenied(true);
        toast.error('Microphone permission denied. Please allow microphone access.');
      } else {
        toast.error('Failed to start recording. Please try again.');
      }
    }
  };
  
  // Stop recording function
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      // Close audio context
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    }
  };
  
  // Cancel recording function
  const cancelRecording = () => {
    stopRecording();
    setAudioBlob(null);
    setAudioUrl(null);
    onCancel();
  };
  
  // Send recorded audio
  const sendAudio = () => {
    if (audioBlob) {
      // Convert blob to base64
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = () => {
        const base64data = reader.result;
        // Call the callback with audio data and duration
        onAudioRecorded({
          audio: base64data,
          audioDuration: recordingTime
        });
      };
    }
  };
  
  // Update visualizer data
  const updateVisualizer = () => {
    if (!analyserRef.current || !isRecording) return;
    
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    const updateData = () => {
      if (!isRecording || !analyserRef.current) return;
      
      analyserRef.current.getByteFrequencyData(dataArray);
      
      // Use a subset of the data for visualization (e.g., every 4th value)
      const visualData = [];
      for (let i = 0; i < bufferLength; i += 4) {
        visualData.push(dataArray[i]);
      }
      
      setVisualizerData(visualData);
      requestAnimationFrame(updateData);
    };
    
    updateData();
  };
  
  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
      
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);
  
  // Render recording button or recording UI based on state
  if (!isRecording && !audioBlob) {
    return (
      <button
        type="button"
        onClick={startRecording}
        disabled={isPermissionDenied}
        className="btn btn-circle btn-ghost"
        title="Record voice message"
      >
        <Mic size={24} className={isPermissionDenied ? 'text-base-content/40' : ''} />
      </button>
    );
  }
  
  return (
    <div className="flex-1 flex items-center gap-2 bg-base-200 rounded-full p-2">
      {isRecording ? (
        <>
          {/* Recording visualizer */}
          <div className="flex-1 h-8 flex items-center gap-0.5">
            {visualizerData.map((value, index) => (
              <div
                key={index}
                className="w-1 bg-primary animate-pulse"
                style={{
                  height: `${Math.max(4, (value / 255) * 32)}px`,
                }}
              />
            ))}
            {visualizerData.length === 0 && (
              <div className="w-full text-center text-xs">Recording...</div>
            )}
          </div>
          
          {/* Recording timer */}
          <div className="text-sm font-medium">{formatTime(recordingTime)}</div>
          
          {/* Stop recording button */}
          <button
            type="button"
            onClick={stopRecording}
            className="btn btn-circle btn-sm btn-error"
          >
            <StopCircle size={18} />
          </button>
          
          {/* Cancel recording button */}
          <button
            type="button"
            onClick={cancelRecording}
            className="btn btn-circle btn-sm btn-ghost"
          >
            <X size={18} />
          </button>
        </>
      ) : (
        <>
          {/* Audio preview after recording */}
          <div className="flex-1 flex items-center gap-2">
            <audio src={audioUrl} controls className="w-full h-8" />
          </div>
          
          {/* Send button */}
          <button
            type="button"
            onClick={sendAudio}
            className="btn btn-circle btn-sm btn-primary"
          >
            <Send size={18} />
          </button>
          
          {/* Cancel button */}
          <button
            type="button"
            onClick={cancelRecording}
            className="btn btn-circle btn-sm btn-ghost"
          >
            <X size={18} />
          </button>
        </>
      )}
    </div>
  );
};

export default VoiceRecorder;