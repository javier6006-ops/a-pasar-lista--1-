
import React from 'react';
import { Person } from '../types';
import { mockRecognitionService } from '../services/mockRecognitionService';
import { TrashIcon } from './icons';

interface RosterListProps {
  roster: Person[];
  onPersonDeleted: (name: string) => void;
}

const RosterList: React.FC<RosterListProps> = ({ roster, onPersonDeleted }) => {
  const handleDelete = async (name: string) => {
    if (window.confirm(`¿Estás seguro de que quieres eliminar a ${name}?`)) {
      try {
        await mockRecognitionService.deletePerson(name);
        onPersonDeleted(name);
      } catch (e: any) {
        alert(`Error al eliminar: ${e.message}`);
      }
    }
  };

  if (roster.length === 0) {
    return <p className="text-gray-400 italic">No hay nadie enrolado todavía.</p>;
  }

  return (
    <ul className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
      {roster.map((person) => (
        <li
          key={person.name}
          className="bg-gray-700/50 p-3 rounded-lg flex items-center justify-between transition-colors hover:bg-gray-700"
        >
          <div>
            <p className="font-semibold text-white">{person.name}</p>
            <p className="text-xs text-gray-400">
              {person.samples} muestras | Añadido: {new Date(person.addedAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={() => handleDelete(person.name)}
            className="text-gray-500 hover:text-red-500 transition-colors p-2 rounded-full hover:bg-red-500/10"
            aria-label={`Eliminar a ${person.name}`}
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </li>
      ))}
    </ul>
  );
};

export default RosterList;
