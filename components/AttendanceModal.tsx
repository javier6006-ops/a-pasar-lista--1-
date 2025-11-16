import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Person, RecognitionResult, AttendanceRecord } from '../types';
import { mockRecognitionService } from '../services/mockRecognitionService';
import { geminiService } from '../services/geminiService';
import Camera from './Camera';
import Spinner from './Spinner';
import { XCircleIcon, DocumentArrowDownIcon } from './icons';

interface AttendanceModalProps {
  onClose: () => void;
  roster: Person[];
}

type SessionState = 'configuring' | 'running' | 'finished';

const AttendanceModal: React.FC<AttendanceModalProps> = ({ onClose, roster }) => {
  const [sessionState, setSessionState] = useState<SessionState>('configuring');
  const [duration, setDuration] = useState(1); // minutes
  const [timeLeft, setTimeLeft] = useState(0);
  const [present, setPresent] = useState<AttendanceRecord[]>([]);
  const [lastResult, setLastResult] = useState<RecognitionResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const [summary, setSummary] = useState<string | null>(null);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  // FIX: In a browser environment, setInterval returns a number, not a NodeJS.Timeout object.
  // FIX: Initialize useRef with null. The `useRef` hook requires an initial value when a generic type is provided.
  const intervalRef = useRef<number | null>(null);
  const cameraRef = useRef<{ capture: () => string | null }>(null);

  const processFrame = useCallback(async () => {
    if (isProcessing || !cameraRef.current) return;

    const imageSrc = cameraRef.current.capture();
    if (!imageSrc) return;

    setIsProcessing(true);
    try {
      const result = await mockRecognitionService.recognize(imageSrc);
      setLastResult(result);
      if (result && result.name !== 'unknown') {
        setPresent((prev) => {
          if (prev.find((p) => p.name === result.name)) {
            return prev;
          }
          return [...prev, { name: result.name, firstSeen: new Date().toLocaleTimeString() }];
        });
      }
    } catch (error) {
      console.error("Recognition error:", error);
    } finally {
      setIsProcessing(false);
    }
  }, [isProcessing]);
  
  useEffect(() => {
    if (sessionState === 'running') {
      setTimeLeft(duration * 60);
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            if (intervalRef.current) {
              clearInterval(intervalRef.current);
            }
            setSessionState('finished');
            // Save session to history
            mockRecognitionService.saveAttendanceSession({
              duration: duration,
              present: present,
              rosterSnapshot: roster,
            });
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      intervalRef.current = setInterval(processFrame, 1500);

      return () => {
        clearInterval(timer);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionState, duration, processFrame, present, roster]);

  const startSession = () => {
    if (roster.length === 0) {
        alert("El roster está vacío. Enrola a alguien primero.");
        return;
    }
    setSessionState('running');
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  const handleGenerateSummary = async () => {
    setIsGeneratingSummary(true);
    setSummary(null);
    const presentNames = present.map(p => p.name);
    const absentNames = roster.filter(p => !presentNames.includes(p.name)).map(p => p.name);
    try {
        const generatedSummary = await geminiService.generateAttendanceSummary(presentNames, absentNames);
        setSummary(generatedSummary);
    } catch (e) {
        setSummary("Error al generar el resumen. Por favor, asegúrate que la API Key de Gemini esté configurada.");
        console.error(e);
    } finally {
        setIsGeneratingSummary(false);
    }
  };

  const handleExport = () => {
    const presentNames = present.map(p => p.name);
    const absent = roster.filter(p => !presentNames.includes(p.name));

    let csvContent = "data:text/csv;charset=utf-8,Nombre,Estado,Hora de Registro\n";

    present.forEach(record => {
        csvContent += `${record.name},Presente,${record.firstSeen}\n`;
    });

    absent.forEach(person => {
        csvContent += `${person.name},Ausente,N/A\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    const now = new Date();
    const timestamp = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}-${String(now.getMinutes()).padStart(2, '0')}`;
    link.setAttribute("download", `asistencia_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderContent = () => {
    switch (sessionState) {
      case 'configuring':
        return (
          <div className="text-center p-8">
            <h3 className="text-2xl font-bold mb-4">Configurar Sesión de Asistencia</h3>
            <div className="max-w-xs mx-auto">
              <label htmlFor="duration" className="block text-sm font-medium text-gray-300 mb-2">
                Duración de la sesión (minutos)
              </label>
              <input
                id="duration"
                type="number"
                value={duration}
                onChange={(e) => setDuration(Math.max(1, parseInt(e.target.value, 10)))}
                min="1"
                max="180"
                className="w-full bg-gray-900 border border-gray-600 rounded-md px-3 py-2 text-white text-center focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 outline-none"
              />
            </div>
            <button
              onClick={startSession}
              className="mt-6 bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-3 px-6 rounded-lg transition-colors text-lg"
            >
              Iniciar Sesión
            </button>
          </div>
        );
      case 'running':
        return (
          <div className="grid md:grid-cols-3 gap-6 p-6">
            <div className="md:col-span-2 relative">
              <div className="aspect-[4/3] bg-gray-900 rounded-md overflow-hidden border border-gray-700">
                <Camera ref={cameraRef} detectionResult={lastResult} />
              </div>
              <div className="absolute top-4 right-4 bg-black/50 p-2 rounded-md text-2xl font-mono">
                {formatTime(timeLeft)}
              </div>
            </div>
            <div className="bg-gray-900/50 p-4 rounded-md border border-gray-700">
              <h3 className="text-xl font-bold text-fuchsia-400 mb-2">Presentes ({present.length}/{roster.length})</h3>
              <ul className="space-y-2 max-h-80 overflow-y-auto">
                {present.map(p => (
                  <li key={p.name} className="bg-gray-700 p-2 rounded text-sm flex justify-between">
                    <span>{p.name}</span>
                    <span className="text-gray-400">{p.firstSeen}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );
      case 'finished':
        const presentNames = present.map(p => p.name);
        const absent = roster.filter(p => !presentNames.includes(p.name));
        
        return (
          <div className="p-6 md:p-8 flex flex-col h-full">
            <h3 className="text-3xl font-bold text-cyan-400 mb-6 text-center">Sesión Finalizada</h3>
            
            <div className="grid md:grid-cols-2 gap-6 flex-grow min-h-0">
              {/* Present List */}
              <div className="bg-gray-900/50 rounded-lg border border-gray-700 flex flex-col">
                <h4 className="text-lg font-bold text-green-400 p-3 border-b border-gray-700 flex justify-between items-center">
                  <span>Presentes</span>
                  <span>{present.length}/{roster.length}</span>
                </h4>
                <ul className="space-y-1 p-3 overflow-y-auto">
                  {present.length > 0 ? present.map(p => (
                    <li key={p.name} className="text-gray-300 p-2 rounded bg-gray-800/50 flex justify-between items-center text-sm">
                      <span>{p.name}</span>
                      <span className="text-gray-500">{p.firstSeen}</span>
                    </li>
                  )) : <li className="text-gray-500 italic p-2">Nadie presente.</li>}
                </ul>
              </div>

              {/* Absent List */}
              <div className="bg-gray-900/50 rounded-lg border border-gray-700 flex flex-col">
                <h4 className="text-lg font-bold text-red-400 p-3 border-b border-gray-700 flex justify-between items-center">
                  <span>Ausentes</span>
                  <span>{absent.length}/{roster.length}</span>
                </h4>
                <ul className="space-y-1 p-3 overflow-y-auto">
                  {absent.length > 0 ? absent.map(p => (
                    <li key={p.name} className="text-gray-300 p-2 rounded bg-gray-800/50">{p.name}</li>
                  )) : <li className="text-gray-500 italic p-2">¡Asistencia perfecta!</li>}
                </ul>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <button 
                onClick={handleGenerateSummary}
                disabled={isGeneratingSummary}
                className="bg-fuchsia-600 hover:bg-fuchsia-700 disabled:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                {isGeneratingSummary ? <><Spinner /> Generando...</> : "✨ Generar Resumen con IA"}
              </button>
              <button
                onClick={handleExport}
                className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <DocumentArrowDownIcon className="w-5 h-5" />
                Exportar Lista
              </button>
            </div>
            
            {summary && (
              <div className="mt-6 p-4 bg-gray-900/50 rounded-lg border border-gray-700 text-left max-w-3xl mx-auto w-full">
                  <h4 className="font-bold text-fuchsia-400 mb-2">Resumen por Gemini:</h4>
                  <p className="text-gray-300 whitespace-pre-wrap">{summary}</p>
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-5xl border border-gray-700 max-h-[90vh] flex flex-col">
        <header className="flex justify-between items-center p-4 border-b border-gray-700">
          <h2 className="text-2xl font-bold text-cyan-400">Pasar Lista</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <XCircleIcon className="w-8 h-8" />
          </button>
        </header>
        <div className="flex-grow overflow-y-auto">
          {renderContent()}
        </div>
      </div>
    </div>
  );
};

export default AttendanceModal;