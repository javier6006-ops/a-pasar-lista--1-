
import React, { useState, useEffect, useCallback } from 'react';
import { AttendanceSession } from '../types';
import { mockRecognitionService } from '../services/mockRecognitionService';
import Spinner from './Spinner';
import { XCircleIcon, DocumentArrowDownIcon, TrashIcon, ArrowUturnLeftIcon } from './icons';

const HistoryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const [history, setHistory] = useState<AttendanceSession[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedSession, setSelectedSession] = useState<AttendanceSession | null>(null);

    const loadHistory = useCallback(async () => {
        setIsLoading(true);
        const data = await mockRecognitionService.getAttendanceHistory();
        setHistory(data);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const handleDelete = async (sessionId: number) => {
        if (window.confirm('¿Estás seguro de que quieres eliminar este registro de asistencia? Esta acción no se puede deshacer.')) {
            await mockRecognitionService.deleteAttendanceSession(sessionId);
            setHistory(prev => prev.filter(s => s.id !== sessionId));
            if (selectedSession?.id === sessionId) {
                setSelectedSession(null);
            }
        }
    };
    
    const handleExport = (session: AttendanceSession) => {
        const presentNames = session.present.map(p => p.name);
        const absent = session.rosterSnapshot.filter(p => !presentNames.includes(p.name));
    
        let csvContent = "data:text/csv;charset=utf-8,Nombre,Estado,Hora de Registro\n";
    
        session.present.forEach(record => {
            csvContent += `${record.name},Presente,${record.firstSeen}\n`;
        });
    
        absent.forEach(person => {
            csvContent += `${person.name},Ausente,N/A\n`;
        });
    
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        const sessionDate = new Date(session.date);
        const timestamp = `${sessionDate.getFullYear()}-${String(sessionDate.getMonth() + 1).padStart(2, '0')}-${String(sessionDate.getDate()).padStart(2, '0')}_${String(sessionDate.getHours()).padStart(2, '0')}-${String(sessionDate.getMinutes()).padStart(2, '0')}`;
        link.setAttribute("download", `asistencia_${timestamp}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const renderSessionDetails = () => {
        if (!selectedSession) return null;

        const presentNames = selectedSession.present.map(p => p.name);
        const absent = selectedSession.rosterSnapshot.filter(p => !presentNames.includes(p.name));

        return (
            <div className="p-6 md:p-8 flex flex-col h-full">
                <div className="flex justify-between items-center mb-4 flex-wrap gap-2">
                    <div>
                        <h3 className="text-2xl font-bold text-cyan-400">Detalles de la Sesión</h3>
                        <p className="text-gray-400">{new Date(selectedSession.date).toLocaleString()}</p>
                    </div>
                    <button
                        onClick={() => setSelectedSession(null)}
                        className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                    >
                        <ArrowUturnLeftIcon className="w-5 h-5" />
                        Volver a la Lista
                    </button>
                </div>
                
                <div className="grid md:grid-cols-2 gap-6 flex-grow min-h-0">
                    <div className="bg-gray-900/50 rounded-lg border border-gray-700 flex flex-col">
                        <h4 className="text-lg font-bold text-green-400 p-3 border-b border-gray-700 flex justify-between items-center">
                            <span>Presentes</span>
                            <span>{selectedSession.present.length}/{selectedSession.rosterSnapshot.length}</span>
                        </h4>
                        <ul className="space-y-1 p-3 overflow-y-auto">
                            {selectedSession.present.length > 0 ? selectedSession.present.map(p => (
                                <li key={p.name} className="text-gray-300 p-2 rounded bg-gray-800/50 flex justify-between items-center text-sm">
                                <span>{p.name}</span>
                                <span className="text-gray-500">{p.firstSeen}</span>
                                </li>
                            )) : <li className="text-gray-500 italic p-2">Nadie estuvo presente.</li>}
                        </ul>
                    </div>

                    <div className="bg-gray-900/50 rounded-lg border border-gray-700 flex flex-col">
                        <h4 className="text-lg font-bold text-red-400 p-3 border-b border-gray-700 flex justify-between items-center">
                            <span>Ausentes</span>
                            <span>{absent.length}/{selectedSession.rosterSnapshot.length}</span>
                        </h4>
                        <ul className="space-y-1 p-3 overflow-y-auto">
                            {absent.length > 0 ? absent.map(p => (
                                <li key={p.name} className="text-gray-300 p-2 rounded bg-gray-800/50">{p.name}</li>
                            )) : <li className="text-gray-500 italic p-2">¡Asistencia perfecta!</li>}
                        </ul>
                    </div>
                </div>

                <div className="mt-6 flex justify-center">
                    <button
                        onClick={() => handleExport(selectedSession)}
                        className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                        <DocumentArrowDownIcon className="w-5 h-5" />
                        Exportar Lista
                    </button>
                </div>
            </div>
        );
    };

    const renderHistoryList = () => (
        <div className="p-6">
             {isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <Spinner />
                    <span className="ml-2">Cargando historial...</span>
                </div>
            ) : history.length === 0 ? (
                <p className="text-center text-gray-400 italic py-8">No hay registros de asistencia guardados.</p>
            ) : (
                <ul className="space-y-3">
                    {history.map(session => (
                        <li key={session.id} className="bg-gray-700/50 rounded-lg flex items-center justify-between transition-colors hover:bg-gray-700">
                             <button onClick={() => setSelectedSession(session)} className="flex-grow text-left p-4">
                                <p className="font-semibold text-white">Sesión del {new Date(session.date).toLocaleString()}</p>
                                <p className="text-xs text-gray-400">
                                    {session.present.length} de {session.rosterSnapshot.length} presentes | Duración: {session.duration} min
                                </p>
                            </button>
                             <button
                                onClick={() => handleDelete(session.id)}
                                className="text-gray-500 hover:text-red-500 transition-colors p-4 rounded-full hover:bg-red-500/10"
                                aria-label="Eliminar sesión"
                            >
                                <TrashIcon className="w-5 h-5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
    
    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-4xl border border-gray-700 max-h-[90vh] flex flex-col">
                <header className="flex justify-between items-center p-4 border-b border-gray-700">
                    <h2 className="text-2xl font-bold text-cyan-400">
                        {selectedSession ? 'Detalles de la Sesión' : 'Historial de Asistencia'}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                        <XCircleIcon className="w-8 h-8" />
                    </button>
                </header>
                <div className="flex-grow overflow-y-auto">
                    {selectedSession ? renderSessionDetails() : renderHistoryList()}
                </div>
            </div>
        </div>
    );
};

export default HistoryModal;
