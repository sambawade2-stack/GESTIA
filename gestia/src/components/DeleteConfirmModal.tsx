'use client';

import { AlertTriangle, XCircle, Trash2 } from 'lucide-react';

interface DeleteConfirmModalProps {
  title: string;
  message: string;
  itemName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function DeleteConfirmModal({
  title,
  message,
  itemName,
  onConfirm,
  onCancel,
}: DeleteConfirmModalProps) {
  return (
    <div className="p-6 space-y-6">
      {/* Icône d'alerte */}
      <div className="flex justify-center">
        <div className="p-4 rounded-full bg-red-100">
          <AlertTriangle className="w-12 h-12 text-red-600" />
        </div>
      </div>

      {/* Contenu */}
      <div className="text-center space-y-2">
        <h3 className="text-xl font-semibold text-gray-900">{title}</h3>
        <p className="text-gray-600">
          {message}
        </p>
        <p className="text-lg font-medium text-gray-900 mt-4">
          "{itemName}"
        </p>
        <p className="text-sm text-red-600 mt-2">
          Cette action est irréversible.
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-3 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
        >
          <XCircle className="w-4 h-4" />
          <span>Annuler</span>
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="flex-1 px-4 py-3 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors shadow-sm flex items-center justify-center gap-2"
        >
          <Trash2 className="w-4 h-4" />
          <span>Supprimer</span>
        </button>
      </div>
    </div>
  );
}

