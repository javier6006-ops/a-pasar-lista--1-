
import React, { useState, useEffect, useCallback } from 'react';
import { Person } from './types';
import { mockRecognitionService } from './services/mockRecognitionService';
import Dashboard from './components/Dashboard';
import EnrollModal from './components/EnrollModal';
import AttendanceModal from './components/AttendanceModal';
import RosterList from './components/RosterList';
import { UsersIcon } from './components/icons';
import HistoryModal from './components/HistoryModal';

type ModalType = 'enroll' | 'attendance' | 'roster' | 'history' | null;

const App: React.FC = () => {
  const [modal, setModal] = useState<ModalType>(null);
  const [roster, setRoster] = useState<Person[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshRoster = useCallback(async () => {
    setIsLoading(true);
    const currentRoster = await mockRecognitionService.getRoster();
    setRoster(currentRoster);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    refreshRoster();
  }, [refreshRoster]);

  const handleEnrollSuccess = () => {
    setModal(null);
    refreshRoster();
  };
  
  const handleCloseModal = () => {
    setModal(null);
  };

  const handlePersonDeleted = (name: string) => {
    setRoster(prev => prev.filter(p => p.name !== name));
  }

  const renderModal = () => {
    switch (modal) {
      case 'enroll':
        return <EnrollModal onClose={handleCloseModal} onEnrollSuccess={handleEnrollSuccess} />;
      case 'attendance':
        return <AttendanceModal onClose={handleCloseModal} roster={roster} />;
      case 'history':
        return <HistoryModal onClose={handleCloseModal} />;
      case 'roster':
        // Roster is now displayed inline, so this case might not be used, but keeping for potential future use.
        handleCloseModal();
        return null;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white font-sans flex flex-col items-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-cyan-400">A pasar lista</h1>
          <p className="text-gray-400 mt-2 text-lg">Sistema de Asistencia Facial</p>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Dashboard 
              onEnroll={() => setModal('enroll')} 
              onStartAttendance={() => setModal('attendance')}
              onShowHistory={() => setModal('history')}
            />
          </div>
          <div className="lg:col-span-1 bg-gray-800/50 rounded-lg p-6 shadow-lg border border-gray-700">
            <h2 className="text-2xl font-bold text-fuchsia-400 mb-4 flex items-center">
              <UsersIcon className="w-6 h-6 mr-2" />
              Roster
            </h2>
            {isLoading ? (
              <p className="text-gray-400">Cargando roster...</p>
            ) : (
              <RosterList roster={roster} onPersonDeleted={handlePersonDeleted} />
            )}
          </div>
        </main>
        
        {renderModal()}

        <footer className="text-center mt-12 text-gray-500 text-sm">
          <p>Powered by React, Tailwind CSS, and Gemini AI</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
