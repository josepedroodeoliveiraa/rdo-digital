import { useState, useRef, useCallback } from 'react';

interface UseCameraOptions {
  facingMode?: 'user' | 'environment';
}

interface UseCameraState {
  photo: string | null;
  error: string | null;
  isCapturing: boolean;
}

export function useCamera(options: UseCameraOptions = {}) {
  const [state, setState] = useState<UseCameraState>({
    photo: null,
    error: null,
    isCapturing: false,
  });
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const { facingMode = 'environment' } = options;

  const startCamera = useCallback(async (videoElement: HTMLVideoElement) => {
    try {
      setState(prev => ({ ...prev, isCapturing: true, error: null }));
      
      // Stop any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      videoRef.current = videoElement;
      videoElement.srcObject = stream;
      streamRef.current = stream;
      
      await videoElement.play();
      setState(prev => ({ ...prev, isCapturing: false }));
    } catch (error) {
      let errorMessage = 'Erro ao acessar câmera';
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          errorMessage = 'Permissão de câmera negada. Ative nas configurações.';
        } else if (error.name === 'NotFoundError') {
          errorMessage = 'Nenhuma câmera encontrada no dispositivo.';
        }
      }
      setState(prev => ({ ...prev, error: errorMessage, isCapturing: false }));
    }
  }, [facingMode]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current) {
      setState(prev => ({ ...prev, error: 'Câmera não inicializada' }));
      return null;
    }

    const video = videoRef.current;
    
    if (!canvasRef.current) {
      canvasRef.current = document.createElement('canvas');
    }
    
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setState(prev => ({ ...prev, error: 'Erro ao capturar foto' }));
      return null;
    }

    ctx.drawImage(video, 0, 0);
    
    // Add timestamp overlay
    const now = new Date();
    const timestamp = now.toLocaleString('pt-BR');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
    ctx.fillStyle = 'white';
    ctx.font = '16px Inter, sans-serif';
    ctx.fillText(timestamp, 10, canvas.height - 15);

    const photoData = canvas.toDataURL('image/jpeg', 0.8);
    setState(prev => ({ ...prev, photo: photoData }));
    
    return photoData;
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const clearPhoto = useCallback(() => {
    setState(prev => ({ ...prev, photo: null }));
  }, []);

  return {
    ...state,
    startCamera,
    capturePhoto,
    stopCamera,
    clearPhoto,
  };
}
