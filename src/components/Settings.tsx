import { useState, useEffect, useRef } from 'react';
import { Plus, Edit2, Trash2, X, Save, Tag, User, Camera, Upload, Settings as SettingsIcon } from 'lucide-react';
import { useCategories, ExpenseCategory } from '../hooks/useCategories';
import { useOwners, ExpenseOwner } from '../hooks/useOwners';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';
import { PageHeader } from './PageHeader';
import { BackupRestore } from './BackupRestore';
import { NotificationSettings } from './NotificationSettings';
import { InactiveItemsManager } from './InactiveItemsManager';
import { CategoriesManager } from './CategoriesManager';
import { AdminBackup } from './AdminBackup';
import { UserManagement } from './UserManagement';

export function Settings() {
  const { isAdmin, userRole, user } = useAuth();
  const [activeTab, setActiveTab] = useState<'profile' | 'categories' | 'unified-categories' | 'owners' | 'backup' | 'admin-backup' | 'user-management' | 'notifications' | 'inactive'>('profile');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile, expense categories and owners"
        icon={SettingsIcon}
      />

      {/* Debug info - remove after testing */}
      <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4 text-sm">
        <p><strong>Debug Info:</strong></p>
        <p>Email: {user?.email}</p>
        <p>Role: {userRole || 'loading...'}</p>
        <p>Is Admin: {isAdmin ? 'Yes' : 'No'}</p>
        <p>If you are admin and tabs are not showing, try logging out and back in.</p>
      </div>

      <div className="border-b border-slate-200">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'profile'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            User Settings
          </button>
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'categories'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Categories
          </button>
          <button
            onClick={() => setActiveTab('unified-categories')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'unified-categories'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Categories (New)
          </button>
          <button
            onClick={() => setActiveTab('owners')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'owners'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Owners
          </button>
          <button
            onClick={() => setActiveTab('backup')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'backup'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Backup & Restore
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'notifications'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Notifications
          </button>
          <button
            onClick={() => setActiveTab('inactive')}
            className={`px-6 py-3 font-semibold text-sm transition-all ${
              activeTab === 'inactive'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
            }`}
          >
            Inactive Items
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab('admin-backup')}
              className={`px-6 py-3 font-semibold text-sm transition-all ${
                activeTab === 'admin-backup'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
              }`}
            >
              Admin Backup
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => setActiveTab('user-management')}
              className={`px-6 py-3 font-semibold text-sm transition-all ${
                activeTab === 'user-management'
                  ? 'border-b-2 border-blue-500 text-blue-600'
                  : 'text-slate-600 hover:text-slate-900 hover:border-b-2 hover:border-slate-300'
              }`}
            >
              User Management
            </button>
          )}
        </div>
      </div>

      {activeTab === 'profile' && (
        <div>
          <ProfileSettings />
        </div>
      )}

      {activeTab === 'categories' && (
        <div>
          <h3 className="text-lg font-semibold text-slate-900 mb-4">Expense Categories</h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CategoryManager type="bill" title="Bill
Categories" />
            <CategoryManager type="living" title="Living Expense Categories" />
            <CategoryManager type="needs_wants" title="Discretionary Categories" />
          </div>
        </div>
      )}

      {activeTab === 'unified-categories' && (
        <div>
          <CategoriesManager />
        </div>
      )}

      {activeTab === 'owners' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Expense Owners</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <OwnerManager type="bill" title="Bill
Owners" />
              <OwnerManager type="living" title="Living Expense Owners" />
              <OwnerManager type="needs_wants" title="Needs/Wants Owners" />
            </div>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">Income Owners</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <IncomeOwnerManager />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'backup' && (
        <div>
          <BackupRestore />
        </div>
      )}

      {activeTab === 'notifications' && (
        <div>
          <NotificationSettings />
        </div>
      )}

      {activeTab === 'inactive' && (
        <div>
          <InactiveItemsManager />
        </div>
      )}

      {activeTab === 'admin-backup' && (
        <div>
          <AdminBackup />
        </div>
      )}

      {activeTab === 'user-management' && (
        <div>
          <UserManagement />
        </div>
      )}
    </div>
  );
}

function CategoryManager({ type, title }: { type: 'bill' | 'living' | 'needs_wants'; title: string }) {
  const { categories, loading, addCategory, updateCategory, deleteCategory } = useCategories(type);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateCategory(editingId, { name: formData.name });
      } else {
        await addCategory({ name: formData.name, type });
      }
      resetForm();
    } catch (error: any) {
      console.error('Error saving category:', error);
      alert(error.message || 'Failed to save category');
    }
  };

  const handleEdit = (category: ExpenseCategory) => {
    setEditingId(category.id);
    setFormData({ name: category.name });
    setIsFormOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDelete = async () => {
    if (deleteConfirm.id) {
      await deleteCategory(deleteConfirm.id);
    }
    setDeleteConfirm({ isOpen: false, id: null });
  };

  const resetForm = () => {
    setFormData({ name: '' });
    setEditingId(null);
    setIsFormOpen(false);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
      <div className="p-6 border-b border-slate-200">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Tag className="text-blue-600 flex-shrink-0" size={20} />
            <h3 className="text-lg font-semibold text-slate-900 whitespace-pre-line">{title}</h3>
          </div>
          <button
            onClick={() => {
              setIsFormOpen(true);
              setTimeout(() => inputRef.current?.focus(), 100);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
          >
            <Plus size={18} className="text-white" />
            Add Category
          </button>
        </div>
      </div>

      <div className="p-6">
        {isFormOpen && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-slate-900">
                {editingId ? 'Edit Category' : 'New Category'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  Category Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ name: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Groceries, Utilities"
                  required
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
                >
                  <Save size={18} className="text-white" />
                  {editingId ? 'Update' : 'Add'} Category
                </button>
              </div>
            </div>
          </form>
        )}

        {categories.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Tag size={48} className="mx-auto mb-2 text-gray-300" />
            <p>No categories yet. Add your first category!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between p-3 border-2 border-slate-200 rounded-lg hover:bg-slate-100"
              >
                <div className="flex items-center gap-2">
                  <Tag size={16} className="text-gray-400" />
                  <span className="font-medium text-slate-900">{category.name}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(category)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit category"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(category.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete category"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Category"
        message="Are you sure you want to delete this category? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, id: null })}
      />
    </div>
  );
}

function OwnerManager({ type, title }: { type: 'bill' | 'living' | 'needs_wants'; title: string }) {
  const { owners, loading, addOwner, updateOwner, deleteOwner } = useOwners(type);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateOwner(editingId, { name: formData.name });
      } else {
        await addOwner({ name: formData.name, type });
      }
      resetForm();
    } catch (error: any) {
      console.error('Error saving owner:', error);
      alert(error.message || 'Failed to save owner');
    }
  };

  const handleEdit = (owner: ExpenseOwner) => {
    setEditingId(owner.id);
    setFormData({ name: owner.name });
    setIsFormOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDelete = async () => {
    if (deleteConfirm.id) {
      await deleteOwner(deleteConfirm.id);
    }
    setDeleteConfirm({ isOpen: false, id: null });
  };

  const resetForm = () => {
    setFormData({ name: '' });
    setEditingId(null);
    setIsFormOpen(false);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
      <div className="p-6 border-b border-slate-200">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <User className="text-blue-600 flex-shrink-0" size={20} />
            <h3 className="text-lg font-semibold text-slate-900 whitespace-pre-line">{title}</h3>
          </div>
          <button
            onClick={() => {
              setIsFormOpen(true);
              setTimeout(() => inputRef.current?.focus(), 100);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
          >
            <Plus size={18} className="text-white" />
            Add Owner
          </button>
        </div>
      </div>

      <div className="p-6">
        {isFormOpen && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-slate-900">
                {editingId ? 'Edit Owner' : 'New Owner'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  Owner Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ name: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Kristina, Tom, Hobbs"
                  required
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
                >
                  <Save size={18} className="text-white" />
                  {editingId ? 'Update' : 'Add'} Owner
                </button>
              </div>
            </div>
          </form>
        )}

        {owners.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <User size={48} className="mx-auto mb-2 text-gray-300" />
            <p>No owners yet. Add your first owner!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {owners.map((owner) => (
              <div
                key={owner.id}
                className="flex items-center justify-between p-3 border-2 border-slate-200 rounded-lg hover:bg-slate-100"
              >
                <div className="flex items-center gap-2">
                  <User size={16} className="text-gray-400" />
                  <span className="font-medium text-slate-900">{owner.name}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(owner)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit owner"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(owner.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete owner"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Owner"
        message="Are you sure you want to delete this owner? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, id: null })}
      />
    </div>
  );
}

function IncomeOwnerManager() {
  const [owners, setOwners] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '' });
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null }>({ isOpen: false, id: null });
  const inputRef = useRef<HTMLInputElement>(null);

  const loadOwners = async () => {
    try {
      const { supabase } = await import('../lib/supabase');
      const { data, error } = await supabase
        .from('income_owners')
        .select('*')
        .order('name');

      if (error) throw error;
      setOwners(data || []);
    } catch (error) {
      console.error('Error loading income owners:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOwners();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { supabase } = await import('../lib/supabase');

      const { data: existing } = await supabase
        .from('income_owners')
        .select('id')
        .eq('name', formData.name.trim())
        .maybeSingle();

      if (existing && existing.id !== editingId) {
        alert('An income owner with this name already exists');
        return;
      }

      if (editingId) {
        await supabase
          .from('income_owners')
          .update({ name: formData.name.trim() })
          .eq('id', editingId);
      } else {
        await supabase
          .from('income_owners')
          .insert([{ name: formData.name.trim() }]);
      }

      resetForm();
      loadOwners();
    } catch (error) {
      console.error('Error saving income owner:', error);
      alert('Failed to save income owner');
    }
  };

  const handleEdit = (owner: { id: string; name: string }) => {
    setEditingId(owner.id);
    setFormData({ name: owner.name });
    setIsFormOpen(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleDelete = async (id: string) => {
    setDeleteConfirm({ isOpen: true, id });
  };

  const confirmDelete = async () => {
    if (deleteConfirm.id) {
      try {
        const { supabase } = await import('../lib/supabase');
        await supabase
          .from('income_owners')
          .delete()
          .eq('id', deleteConfirm.id);
        loadOwners();
      } catch (error) {
        console.error('Error deleting income owner:', error);
      }
    }
    setDeleteConfirm({ isOpen: false, id: null });
  };

  const resetForm = () => {
    setFormData({ name: '' });
    setEditingId(null);
    setIsFormOpen(false);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
      <div className="p-6 border-b border-slate-200">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <User className="text-blue-600 flex-shrink-0" size={20} />
            <h3 className="text-lg font-semibold text-slate-900">Income Owners</h3>
          </div>
          <button
            onClick={() => {
              setIsFormOpen(true);
              setTimeout(() => inputRef.current?.focus(), 100);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
          >
            <Plus size={18} className="text-white" />
            Add Owner
          </button>
        </div>
      </div>

      <div className="p-6">
        {isFormOpen && (
          <form onSubmit={handleSubmit} className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-slate-900">
                {editingId ? 'Edit Income Owner' : 'New Income Owner'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-600 mb-1">
                  Owner Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ name: e.target.value })}
                  className="w-full px-3 py-2 border-2 border-gray-300 bg-slate-100 text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Kristina, Tom"
                  required
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors w-full"
                >
                  <Save size={18} className="text-white" />
                  {editingId ? 'Update' : 'Add'} Owner
                </button>
              </div>
            </div>
          </form>
        )}

        {owners.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <User size={48} className="mx-auto mb-2 text-gray-300" />
            <p>No income owners yet. Add your first income owner!</p>
          </div>
        ) : (
          <div className="space-y-2">
            {owners.map((owner) => (
              <div
                key={owner.id}
                className="flex items-center justify-between p-3 border-2 border-slate-200 rounded-lg hover:bg-slate-100"
              >
                <div className="flex items-center gap-2">
                  <User size={16} className="text-gray-400" />
                  <span className="font-medium text-slate-900">{owner.name}</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(owner)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit owner"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(owner.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete owner"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteConfirm.isOpen}
        title="Delete Income Owner"
        message="Are you sure you want to delete this income owner? This action cannot be undone."
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteConfirm({ isOpen: false, id: null })}
      />
    </div>
  );
}

function ProfileSettings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setFirstName(data.first_name || '');
        setLastName(data.last_name || '');
        setPhotoUrl(data.profile_photo_url || '');
      }
    } catch (error: any) {
      console.error('Error loading profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          first_name: firstName,
          last_name: lastName,
          profile_photo_url: photoUrl
        });

      if (error) throw error;

      window.dispatchEvent(new Event('profileUpdated'));
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!user || !e.target.files || e.target.files.length === 0) return;

    const file = e.target.files[0];
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Math.random()}.${fileExt}`;

    setUploadingPhoto(true);
    setMessage(null);

    try {
      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('profile-photos')
        .getPublicUrl(fileName);

      setPhotoUrl(publicUrl);

      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({
          id: user.id,
          first_name: firstName,
          last_name: lastName,
          profile_photo_url: publicUrl
        });

      if (updateError) throw updateError;

      window.dispatchEvent(new Event('profileUpdated'));
      setMessage({ type: 'success', text: 'Photo uploaded successfully!' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Failed to upload photo' });
    } finally {
      setUploadingPhoto(false);
    }
  };

  if (loading) {
    return <div className="text-center py-4">Loading profile...</div>;
  }

  const initials = firstName && lastName
    ? `${firstName[0]}${lastName[0]}`.toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() || 'U';

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <div className="flex items-start gap-6">
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-2 border-slate-200 shadow-md"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-slate-900 font-semibold text-2xl shadow-md border-2 border-slate-200">
                  {initials}
                </div>
              )}
              <label className="absolute bottom-0 right-0 bg-white rounded-full p-2 shadow-lg cursor-pointer hover:bg-slate-100 transition-colors border border-slate-200">
                <Camera size={16} className="text-slate-700" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  disabled={uploadingPhoto}
                />
              </label>
            </div>
            {uploadingPhoto && (
              <span className="text-xs text-slate-600">Uploading...</span>
            )}
          </div>

          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                First Name
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="John"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Last Name
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Doe"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-500"
              />
              <p className="text-xs text-slate-500 mt-1">Email cannot be changed</p>
            </div>
          </div>
        </div>

        {message && (
          <div className={`p-4 rounded-lg text-sm font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            {message.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm hover:shadow-md"
          >
            <Save size={18} className="text-white" />
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
