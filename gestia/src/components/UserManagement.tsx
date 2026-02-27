'use client';

import { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  EyeOff,
  Mail,
  Phone,
  User,
  Key,
} from 'lucide-react';
import { createUser, getUsers, toggleUserStatus, deleteUser } from '@/lib/actions';
import { useRouter } from 'next/navigation';

interface UserData {
  id: string;
  email: string;
  nom: string;
  prenom: string | null;
  telephone: string | null;
  role: 'ADMIN' | 'MANAGER' | 'USER';
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export default function UserManagement() {
  const router = useRouter();
  const [users, setUsers] = useState<UserData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Formulaire d'ajout
  const [addForm, setAddForm] = useState({
    email: '',
    nom: '',
    prenom: '',
    telephone: '',
    password: '',
    confirmPassword: '',
    role: 'USER' as 'ADMIN' | 'MANAGER' | 'USER',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Charger les utilisateurs
  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    setIsLoading(true);
    const result = await getUsers();
    if (result.success && result.users) {
      setUsers(result.users as UserData[]);
    }
    setIsLoading(false);
  }

  // Valider le formulaire d'ajout
  function validateAddForm() {
    const newErrors: Record<string, string> = {};

    if (!addForm.email.trim()) {
      newErrors.email = 'Email requis';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addForm.email)) {
      newErrors.email = 'Format d\'email invalide';
    }

    if (!addForm.nom.trim()) {
      newErrors.nom = 'Nom requis';
    }

    if (!addForm.password) {
      newErrors.password = 'Mot de passe requis';
    } else if (addForm.password.length < 8) {
      newErrors.password = 'Minimum 8 caractères';
    }

    if (addForm.password !== addForm.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // Soumettre le formulaire d'ajout
  async function handleAddUser(e: React.FormEvent) {
    e.preventDefault();

    if (!validateAddForm()) return;

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append('email', addForm.email);
    formData.append('nom', addForm.nom);
    formData.append('prenom', addForm.prenom);
    formData.append('telephone', addForm.telephone);
    formData.append('password', addForm.password);
    formData.append('role', addForm.role);

    const result = await createUser(formData);

    if (result.success) {
      setMessage({ type: 'success', text: 'Utilisateur créé avec succès' });
      setShowAddModal(false);
      setAddForm({
        email: '',
        nom: '',
        prenom: '',
        telephone: '',
        password: '',
        confirmPassword: '',
        role: 'USER',
      });
      await loadUsers();
      router.refresh();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: result.error || 'Erreur lors de la création' });
      setTimeout(() => setMessage(null), 5000);
    }

    setIsSubmitting(false);
  }

  // Basculer le statut actif/inactif
  async function handleToggleStatus(user: UserData) {
    const formData = new FormData();
    formData.append('userId', user.id);
    formData.append('isActive', (!user.isActive).toString());

    const result = await toggleUserStatus(formData);

    if (result.success) {
      setMessage({
        type: 'success',
        text: `Utilisateur ${!user.isActive ? 'activé' : 'désactivé'} avec succès`,
      });
      await loadUsers();
      router.refresh();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: result.error || 'Erreur' });
      setTimeout(() => setMessage(null), 5000);
    }
  }

  // Supprimer un utilisateur
  async function handleDeleteUser(userId: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) return;

    const formData = new FormData();
    formData.append('userId', userId);

    const result = await deleteUser(formData);

    if (result.success) {
      setMessage({ type: 'success', text: 'Utilisateur supprimé avec succès' });
      await loadUsers();
      router.refresh();
      setTimeout(() => setMessage(null), 3000);
    } else {
      setMessage({ type: 'error', text: result.error || 'Erreur lors de la suppression' });
      setTimeout(() => setMessage(null), 5000);
    }
  }

  // Badge de rôle avec couleurs
  function RoleBadge({ role }: { role: string }) {
    const colors = {
      ADMIN: 'bg-red-100 text-red-800 border-red-200',
      MANAGER: 'bg-blue-100 text-blue-800 border-blue-200',
      USER: 'bg-gray-100 text-gray-800 border-gray-200',
    };

    const labels = {
      ADMIN: 'Administrateur',
      MANAGER: 'Manager',
      USER: 'Utilisateur',
    };

    return (
      <span className={`px-2 py-1 rounded-md text-xs font-medium border ${colors[role as keyof typeof colors]}`}>
        {labels[role as keyof typeof labels]}
      </span>
    );
  }

  return (
    <div className="space-y-6">
      {/* Message de feedback */}
      {message && (
        <div className={`p-4 rounded-lg border ${
          message.type === 'success'
            ? 'bg-green-50 text-green-800 border-green-200'
            : 'bg-red-50 text-red-800 border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      {/* Header avec bouton d'ajout */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Utilisateurs</h3>
          <p className="text-sm text-gray-600">Gérez les comptes utilisateurs et leurs permissions</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un utilisateur</span>
        </button>
      </div>

      {/* Tableau des utilisateurs */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Utilisateur
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Contact
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Rôle
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Statut
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Dernière connexion
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  Chargement...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                  Aucun utilisateur trouvé
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-[#0047AB]/10">
                        <User className="w-4 h-4 text-[#0047AB]" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900">
                          {user.nom} {user.prenom}
                        </div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {user.telephone || '—'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleStatus(user)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border ${
                        user.isActive
                          ? 'bg-green-50 text-green-800 border-green-200 hover:bg-green-100'
                          : 'bg-gray-50 text-gray-800 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {user.isActive ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          Actif
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3" />
                          Inactif
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                    {user.lastLoginAt
                      ? new Date(user.lastLoginAt).toLocaleDateString('fr-FR')
                      : 'Jamais'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleDeleteUser(user.id)}
                        className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal d'ajout d'utilisateur */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Ajouter un utilisateur</h3>
            </div>
            <form onSubmit={handleAddUser} className="p-6 space-y-6">
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Mail className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="email"
                    value={addForm.email}
                    onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                    placeholder="utilisateur@exemple.com"
                  />
                </div>
                {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
              </div>

              {/* Nom et Prénom */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nom *
                  </label>
                  <input
                    type="text"
                    value={addForm.nom}
                    onChange={(e) => setAddForm({ ...addForm, nom: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                  />
                  {errors.nom && <p className="mt-1 text-sm text-red-600">{errors.nom}</p>}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={addForm.prenom}
                    onChange={(e) => setAddForm({ ...addForm, prenom: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                  />
                </div>
              </div>

              {/* Téléphone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Téléphone
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type="tel"
                    value={addForm.telephone}
                    onChange={(e) => setAddForm({ ...addForm, telephone: e.target.value })}
                    className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                  />
                </div>
              </div>

              {/* Rôle */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rôle *
                </label>
                <select
                  value={addForm.role}
                  onChange={(e) => setAddForm({ ...addForm, role: e.target.value as any })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                >
                  <option value="USER">Utilisateur (Lecture seule)</option>
                  <option value="MANAGER">Manager (Gestion opérationnelle)</option>
                  <option value="ADMIN">Administrateur (Tous les droits)</option>
                </select>
              </div>

              {/* Mot de passe */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mot de passe *
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Key className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={addForm.password}
                    onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
                    className="w-full pl-10 pr-10 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  >
                    {showPassword ? (
                      <EyeOff className="w-5 h-5 text-gray-400" />
                    ) : (
                      <Eye className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
                <p className="mt-1 text-xs text-gray-500">Minimum 8 caractères</p>
              </div>

              {/* Confirmation mot de passe */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Confirmer le mot de passe *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={addForm.confirmPassword}
                  onChange={(e) => setAddForm({ ...addForm, confirmPassword: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#0047AB] focus:border-transparent"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
                )}
              </div>

              {/* Boutons */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 rounded-lg bg-[#0047AB] text-white font-medium hover:bg-[#003d8f] transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Création...' : 'Créer l\'utilisateur'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
