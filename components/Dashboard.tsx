
import React from 'react';
import { UserPlusIcon, VideoCameraIcon, ArchiveBoxIcon } from './icons';

interface DashboardProps {
  onEnroll: () => void;
  onStartAttendance: () => void;
  onShowHistory: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onEnroll, onStartAttendance, onShowHistory }) => {
  const actionButtons = [
    {
      label: 'Enrolar Persona',
      action: onEnroll,
      icon: <UserPlusIcon className="w-8 h-8 mb-2" />,
      color: 'cyan',
      description: 'Añadir una nueva persona al sistema usando tu webcam o un archivo de imagen.'
    },
    {
      label: 'Iniciar Pasar Lista',
      action: onStartAttendance,
      icon: <VideoCameraIcon className="w-8 h-8 mb-2" />,
      color: 'fuchsia',
      description: 'Comenzar una sesión de reconocimiento en tiempo real para tomar asistencia.'
    },
    {
      label: 'Historial de Asistencia',
      action: onShowHistory,
      icon: <ArchiveBoxIcon className="w-8 h-8 mb-2" />,
      color: 'teal',
      description: 'Ver y exportar los registros de sesiones de asistencia pasadas.'
    }
  ];

  return (
    <div className="bg-gray-800/50 rounded-lg p-6 shadow-lg border border-gray-700">
      <h2 className="text-2xl font-bold text-white mb-6">Acciones Rápidas</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {actionButtons.map(({ label, action, icon, color, description }) => (
          <button
            key={label}
            onClick={action}
            className={`
              group p-6 rounded-lg text-left transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-4
              ${color === 'cyan' && 'bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 focus:ring-cyan-500/50'}
              ${color === 'fuchsia' && 'bg-fuchsia-500/10 border border-fuchsia-500/30 hover:bg-fuchsia-500/20 focus:ring-fuchsia-500/50'}
              ${color === 'teal' && 'bg-teal-500/10 border border-teal-500/30 hover:bg-teal-500/20 focus:ring-teal-500/50'}
            `}
          >
            <div className={`
                ${color === 'cyan' && 'text-cyan-400'}
                ${color === 'fuchsia' && 'text-fuchsia-400'}
                ${color === 'teal' && 'text-teal-400'}
            `}>
              {icon}
            </div>
            <h3 className="text-xl font-bold text-white mb-2">{label}</h3>
            <p className="text-gray-400 text-sm">{description}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
