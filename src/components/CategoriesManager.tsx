import { useState, useRef } from 'react';
import { Plus, Edit2, Trash2, X, Save, Tag } from 'lucide-react';
import { useUnifiedCategories, UnifiedCategory } from '../hooks/useUnifiedCategories';
import { ConfirmDialog } from './ConfirmDialog';

export function CategoriesManager() {
  const { categories, loading, addCategory, updateCategory, deleteCategory } = useUnifiedCategories();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category_type: 'expense' as 'expense' | 'income',
    expense_type: 'bill' as 'bill' | 'living' | 'needs_wants',
    income_type: ''
  });
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; id: string | null }>({
    isOpen: false,
    id: null
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateCategory(editingId, {
          name: formData.name,
          expense_type: formData.category_type === 'expense' ? formData.expense_type : null,
          income_type: formData.category_type === 'income' ? formData.income_type : null
        });
      } else {
        await addCategory({
          name: formData.name,
          category_type: formData.category_type,
          expense_type: formData.category_type === 'expense' ? formData.expense_type : null,
          income_type: formData.category_type === 'income' ? formData.income_type : null
        });
      }
      resetForm();
    } catch (error: any) {
      console.error('Error saving category:', error);
      alert(error.message || 'Failed to save category');
    }
  };

  const handleEdit = (category: UnifiedCategory) => {
    setEditingId(category.id);
    setFormData({
      name: category.name,
      category_type: category.category_type,
      expense_type: category.expense_type || 'bill',
      income_type: category.income_type || ''
    });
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
    setFormData({
      name: '',
      category_type: 'expense',
      expense_type: 'bill',
      income_type: ''
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const expenseCategories = categories.filter(c => c.category_type === 'expense');
  const incomeCategories = categories.filter(c => c.category_type === 'income');

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xl font-bold text-slate-900">Unified Category Management</h3>
            <p className="text-sm text-slate-600 mt-1">
              Add categories for both expenses and income in one place
            </p>
          </div>
          <button
            onClick={() => {
              setIsFormOpen(true);
              setTimeout(() => inputRef.current?.focus(), 100);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl font-semibold"
          >
            <Plus size={20} className="text-white" />
            Add Category
          </button>
        </div>

        {isFormOpen && (
          <form onSubmit={handleSubmit} className="mt-6 p-6 bg-white border-2 border-blue-300 rounded-lg shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Edit Category' : 'New Category'}
              </h4>
              <button
                type="button"
                onClick={resetForm}
                className="text-slate-500 hover:text-slate-700 hover:bg-slate-100 p-2 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Category Name
                </label>
                <input
                  ref={inputRef}
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border-2 border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., Groceries, Salary"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Category Type
                </label>
                <select
                  value={formData.category_type}
                  onChange={(e) => setFormData({ ...formData, category_type: e.target.value as 'expense' | 'income' })}
                  className="w-full px-4 py-2 border-2 border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!!editingId}
                >
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
                {editingId && (
                  <p className="text-xs text-slate-500 mt-1">Category type cannot be changed</p>
                )}
              </div>

              {formData.category_type === 'expense' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Expense Type
                  </label>
                  <select
                    value={formData.expense_type}
                    onChange={(e) => setFormData({ ...formData, expense_type: e.target.value as 'bill' | 'living' | 'needs_wants' })}
                    className="w-full px-4 py-2 border-2 border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="bill">Bill</option>
                    <option value="living">Living</option>
                    <option value="needs_wants">Discretionary</option>
                  </select>
                </div>
              )}

              {formData.category_type === 'income' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Income Type
                    <span className="text-xs text-slate-500 ml-2">(Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={formData.income_type}
                    onChange={(e) => setFormData({ ...formData, income_type: e.target.value })}
                    className="w-full px-4 py-2 border-2 border-slate-300 bg-white text-slate-900 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Salary, Freelance, Investment"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6">
              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-lg hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-lg hover:shadow-xl font-semibold"
              >
                <Save size={18} className="text-white" />
                {editingId ? 'Update' : 'Add'} Category
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-3 bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CategoryList
          title="Expense Categories"
          categories={expenseCategories}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
        <CategoryList
          title="Income Categories"
          categories={incomeCategories}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />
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

function CategoryList({
  title,
  categories,
  onEdit,
  onDelete
}: {
  title: string;
  categories: UnifiedCategory[];
  onEdit: (category: UnifiedCategory) => void;
  onDelete: (id: string) => void;
}) {
  const getTypeLabel = (category: UnifiedCategory) => {
    if (category.category_type === 'expense') {
      const typeMap = {
        bill: 'Bill',
        living: 'Living',
        needs_wants: 'Discretionary'
      };
      return typeMap[category.expense_type as keyof typeof typeMap] || '';
    }
    return category.income_type || 'Income';
  };

  const getTypeBadgeColor = (category: UnifiedCategory) => {
    if (category.category_type === 'expense') {
      const colorMap = {
        bill: 'bg-red-100 text-red-700 border-red-300',
        living: 'bg-blue-100 text-blue-700 border-blue-300',
        needs_wants: 'bg-amber-100 text-amber-700 border-amber-300'
      };
      return colorMap[category.expense_type as keyof typeof colorMap] || 'bg-slate-100 text-slate-700';
    }
    return 'bg-emerald-100 text-emerald-700 border-emerald-300';
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl border-2 border-black hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-200">
      <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-slate-100">
        <div className="flex items-center gap-3">
          <Tag className="text-blue-600" size={24} />
          <div>
            <h3 className="text-lg font-bold text-slate-900">{title}</h3>
            <p className="text-sm text-slate-600">{categories.length} categories</p>
          </div>
        </div>
      </div>

      <div className="p-6">
        {categories.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <Tag size={48} className="mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No categories yet</p>
            <p className="text-sm mt-1">Add your first category to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((category) => (
              <div
                key={category.id}
                className="flex items-center justify-between p-4 border-2 border-slate-200 rounded-lg hover:bg-slate-50 transition-colors group"
              >
                <div className="flex items-center gap-3 flex-1">
                  <Tag size={18} className="text-slate-400" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{category.name}</span>
                      <span className={`text-xs px-2 py-1 rounded-full border ${getTypeBadgeColor(category)}`}>
                        {getTypeLabel(category)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => onEdit(category)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Edit category"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button
                    onClick={() => onDelete(category.id)}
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
    </div>
  );
}
