
import React, { useRef, useEffect, useImperativeHandle, forwardRef, useState } from 'react';
import { RecognitionResult } from '../types';
import Spinner from './Spinner';

interface CameraProps {
    detectionResult?: RecognitionResult | null;
}

const Camera = forwardRef<any, CameraProps>(({ detectionResult }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let stream: MediaStream;
        const startCamera = async () => {
            try {
                if(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
                    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                        setIsLoading(false);
                    }
                } else {
                    setError('Tu navegador no soporta el acceso a la cámara.');
                    setIsLoading(false);
                }
            } catch (err) {
                console.error("Error accessing camera:", err);
                setError('No se pudo acceder a la cámara. Revisa los permisos.');
                setIsLoading(false);
            }
        };

        startCamera();

        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    useImperativeHandle(ref, () => ({
        capture: () => {
            const canvas = document.createElement('canvas');
            if (videoRef.current) {
                canvas.width = videoRef.current.videoWidth;
                canvas.height = videoRef.current.videoHeight;
                canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
                return canvas.toDataURL('image/jpeg');
            }
            return null;
        }
    }));

    const name = detectionResult?.name;
    const box = detectionResult?.box;
    const boxColor = name === 'unknown' ? 'border-red-500' : 'border-green-400';
    const labelColor = name === 'unknown' ? 'bg-red-500' : 'bg-green-500';

    return (
        <div className="w-full h-full relative flex items-center justify-center">
            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover transform -scale-x-100" />
            {isLoading && <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50"><Spinner /><p className="mt-2 text-gray-300">Iniciando cámara...</p></div>}
            {error && <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4 text-center text-red-400">{error}</div>}
            {box && videoRef.current && (
                <div 
                    className={`absolute border-2 ${boxColor} pointer-events-none`}
                    style={{
                        left: `${box.x}%`,
                        top: `${box.y}%`,
                        width: `${box.width}%`,
                        height: `${box.height}%`,
                        transform: `translateX(-${2*box.x}%) scaleX(-1)` // Mirror the box
                    }}
                >
                    <div className={`absolute -top-7 left-0 text-white text-sm px-2 py-0.5 rounded-sm ${labelColor}`}>
                        {name} {detectionResult && `(${(detectionResult.confidence * 100).toFixed(0)}%)`}
                    </div>
                </div>
            )}
        </div>
    );
});

export default Camera;
