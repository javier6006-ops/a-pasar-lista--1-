
import React, { useState, useCallback, useRef } from 'react';
import { mockRecognitionService } from '../services/mockRecognitionService';
import Camera from './Camera';
import Spinner from './Spinner';
import { XCircleIcon, CameraIcon, UploadIcon } from './icons';

interface EnrollModalProps {
  onClose: () => void;
  onEnrollSuccess: () => void;
}

type Tab = 'webcam' | 'file';

const EnrollModal: React.FC<EnrollModalProps> = ({ onClose, onEnrollSuccess }) => {
  const [activeTab, setActiveTab] = useState<Tab>('webcam');
  const [name, setName] = useState('');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cameraRef = useRef<{ capture: () => string | null }>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = () => {
    if (cameraRef.current) {
      const imageSrc = cameraRef.current.capture();
      setCapturedImage(imageSrc);
      setError(null);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setCapturedImage(e.target?.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim() || !capturedImage) {
      setError('Por favor, ingresa un nombre y captura/sube una imagen.');
      return;
    }
    setIsEnrolling(true);
    setError(null);
    try {
      await mockRecognitionService.enroll(name.trim(), capturedImage);
      onEnrollSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsEnrolling(false);
    }
  };

  const reset = () => {
    setName('');
    setCapturedImage(null);
    setError(null);
    if(fileInputRef.current) fileInputRef.current.value = "";
  };
  
  const TabButton: React.FC<{tab: Tab, label: string, icon: React.ReactNode}> = ({tab, label, icon}) => (
    <button
      onClick={() => { setActiveTab(tab); reset(); }}
      className={`flex-1 py-3 px-4 text-sm font-medium flex items-center justify-center gap-2 rounded-t-md transition-colors ${
        activeTab === tab ? 'bg-gray-700 text-cyan-400' : 'bg-gray-800 text-gray-400 hover:bg-gray-700/50'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-2xl border border-gray-700 max-h-[90vh] flex flex-col">
        <header className="flex justify-between items-center p-4 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-cyan-400">Enrolar Nueva Persona</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <XCircleIcon className="w-8 h-8" />
          </button>
        </header>

        <div className="p-6 overflow-y-auto">
          <div className="bg-gray-900 rounded-lg p-1 flex mb-6">
              <TabButton tab="webcam" label="Desde Webcam" icon={<CameraIcon className="w-5 h-5"/>} />
              <TabButton tab="file" label="Desde Archivo" icon={<UploadIcon className="w-5 h-5"/>}/>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <div className="flex flex-col items-center">
              <div className="w-full aspect-square bg-gray-900 rounded-md overflow-hidden border border-gray-700 flex items-center justify-center">
                {activeTab === 'webcam' && !capturedImage && <Camera ref={cameraRef} />}
                {activeTab === 'file' && !capturedImage && (
                   <div className="text-center text-gray-500">
                     <UploadIcon className="w-16 h-16 mx-auto mb-2"/>
                     <p>Sube una imagen</p>
                   </div>
                )}
                {capturedImage && <img src={capturedImage} alt="Captura" className="w-full h-full object-cover" />}
              </div>
               {activeTab === 'webcam' && (
                  <button onClick={capturedImage ? () => setCapturedImage(null) : handleCapture} className="mt-4 w-full bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold py-2 px-4 rounded transition-colors">
                    {capturedImage ? 'Tomar Otra Foto' : 'Capturar Foto'}
                  </button>
               )}
               {activeTab === 'file' && (
                  <button onClick={() => fileInputRef.current?.click()} className="mt-4 w-full bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-bold py-2 px-4 rounded transition-colors">
                    {capturedImage ? 'Cambiar Imagen' : 'Seleccionar Imagen'}
                  </button>
               )}
               <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/png, image/jpeg" className="hidden" />
            </div>

            <div className="flex flex-col space-y-4">
              <p className="text-gray-400 text-sm">
                {activeTab === 'webcam' 
                  ? "Centra tu rostro en el recuadro y asegúrate de que haya buena iluminación. Luego, haz click en 'Capturar Foto'."
                  : "Sube una imagen clara donde el rostro sea visible. Se recomiendan retratos frontales."}
              </p>
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-300 mb-1">Nombre</label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Juan_Perez"
                  className="w-full bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
                />
              </div>
              {error && <p className="text-red-400 text-sm">{error}</p>}
              
              <button
                onClick={handleSubmit}
                disabled={isEnrolling || !name || !capturedImage}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-3 px-4 rounded transition-colors disabled:bg-gray-600 disabled:cursor-not-allowed flex items-center justify-center"
              >
                {isEnrolling ? <Spinner /> : 'Enrolar Persona'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnrollModal;
