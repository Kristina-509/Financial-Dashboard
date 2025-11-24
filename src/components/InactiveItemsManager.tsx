import { useState, useEffect } from 'react';
import { RotateCcw, Trash2, Archive } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ConfirmDialog } from './ConfirmDialog';

type InactiveItem = {
  id: string;
  type: 'expense' | 'income' | 'category' | 'savings_goal' | 'owner';
  name: string;
  details?: string;
  created_at?: string;
};

export function InactiveItemsManager() {
  const [inactiveItems, setInactiveItems] = useState<InactiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income' | 'category' | 'savings_goal' | 'owner'>('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InactiveItem | null>(null);

  const fetchInactiveItems = async () => {
    setLoading(true);
    try {
      const items: InactiveItem[] = [];

      const { data: expenses } = await supabase
        .from('expenses')
        .select('id, description, category, amount, created_at')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (expenses) {
        items.push(...expenses.map(e => ({
          id: e.id,
          type: 'expense' as const,
          name: e.description,
          details: `${e.category} - $${Number(e.amount).toFixed(2)}`,
          created_at: e.created_at
        })));
      }

      const { data: income } = await supabase
        .from('income')
        .select('id, source, amount, frequency, created_at')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (income) {
        items.push(...income.map(i => ({
          id: i.id,
          type: 'income' as const,
          name: i.source,
          details: `${i.frequency} - $${Number(i.amount).toFixed(2)}`,
          created_at: i.created_at
        })));
      }

      const { data: categories } = await supabase
        .from('expense_categories')
        .select('id, name, type, created_at')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (categories) {
        items.push(...categories.map(c => ({
          id: c.id,
          type: 'category' as const,
          name: c.name,
          details: c.type,
          created_at: c.created_at
        })));
      }

      const { data: goals } = await supabase
        .from('savings_goals')
        .select('id, goal_name, target_percentage, created_at')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (goals) {
        items.push(...goals.map(g => ({
          id: g.id,
          type: 'savings_goal' as const,
          name: g.goal_name,
          details: `${Number(g.target_percentage)}%`,
          created_at: g.created_at
        })));
      }

      const { data: owners } = await supabase
        .from('expense_owners')
        .select('id, name, type, created_at')
        .eq('is_active', false)
        .order('created_at', { ascending: false });

      if (owners) {
        items.push(...owners.map(o => ({
          id: o.id,
          type: 'owner' as const,
          name: o.name,
          details: o.type,
          created_at: o.created_at
        })));
      }

      setInactiveItems(items);
    } catch (error) {
      console.error('Error fetching inactive items:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInactiveItems();
  }, []);

  const handleReactivate = async (item: InactiveItem) => {
    try {
      const table = item.type === 'expense' ? 'expenses'
        : item.type === 'income' ? 'income'
        : item.type === 'category' ? 'expense_categories'
        : item.type === 'savings_goal' ? 'savings_goals'
        : 'expense_owners';

      const { error } = await supabase
        .from(table)
        .update({ is_active: true })
        .eq('id', item.id);

      if (error) throw error;
      await fetchInactiveItems();
    } catch (error) {
      console.error('Error reactivating item:', error);
    }
  };

  const handlePermanentDelete = async () => {
    if (!itemToDelete) return;

    try {
      const table = itemToDelete.type === 'expense' ? 'expenses'
        : itemToDelete.type === 'income' ? 'income'
        : itemToDelete.type === 'category' ? 'expense_categories'
        : itemToDelete.type === 'savings_goal' ? 'savings_goals'
        : 'expense_owners';

      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', itemToDelete.id);

      if (error) throw error;
      await fetchInactiveItems();
      setShowDeleteConfirm(false);
      setItemToDelete(null);
    } catch (error) {
      console.error('Error permanently deleting item:', error);
    }
  };

  const filteredItems = selectedType === 'all'
    ? inactiveItems
    : inactiveItems.filter(item => item.type === selectedType);

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'expense': return 'Expense';
      case 'income': return 'Income';
      case 'category': return 'Category';
      case 'savings_goal': return 'Savings Goal';
      case 'owner': return 'Owner';
      default: return type;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'expense': return 'bg-red-100 text-red-800';
      case 'income': return 'bg-green-100 text-green-800';
      case 'category': return 'bg-blue-100 text-blue-800';
      case 'savings_goal': return 'bg-purple-100 text-purple-800';
      case 'owner': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Archive className="w-6 h-6 text-slate-600" />
        <h2 className="text-2xl font-bold text-slate-900">Inactive Items</h2>
      </div>

      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          Items marked as inactive are hidden from all views and reports. You can reactivate them at any time,
          or permanently delete them if you no longer need them.
        </p>
      </div>

      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setSelectedType('all')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          All ({inactiveItems.length})
        </button>
        <button
          onClick={() => setSelectedType('expense')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'expense'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Expenses ({inactiveItems.filter(i => i.type === 'expense').length})
        </button>
        <button
          onClick={() => setSelectedType('income')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'income'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Income ({inactiveItems.filter(i => i.type === 'income').length})
        </button>
        <button
          onClick={() => setSelectedType('category')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'category'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Categories ({inactiveItems.filter(i => i.type === 'category').length})
        </button>
        <button
          onClick={() => setSelectedType('savings_goal')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'savings_goal'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Goals ({inactiveItems.filter(i => i.type === 'savings_goal').length})
        </button>
        <button
          onClick={() => setSelectedType('owner')}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            selectedType === 'owner'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Owners ({inactiveItems.filter(i => i.type === 'owner').length})
        </button>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white rounded-xl shadow-2xl border-2 border-black p-12 text-center">
          <Archive className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <p className="text-slate-600 text-lg">No inactive items found</p>
          <p className="text-slate-400 text-sm mt-2">Items you delete will appear here</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-2xl border-2 border-black overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700 text-white">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold">Type</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">Name</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold">Details</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => (
                  <tr key={`${item.type}-${item.id}`} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeBadgeColor(item.type)}`}>
                        {getTypeLabel(item.type)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-900 font-medium">{item.name}</td>
                    <td className="px-6 py-4 text-slate-600 text-sm">{item.details || '-'}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleReactivate(item)}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1.5 text-sm font-medium"
                          title="Reactivate"
                        >
                          <RotateCcw size={14} />
                          Reactivate
                        </button>
                        <button
                          onClick={() => {
                            setItemToDelete(item);
                            setShowDeleteConfirm(true);
                          }}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-1.5 text-sm font-medium"
                          title="Permanently Delete"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showDeleteConfirm && itemToDelete && (
        <ConfirmDialog
          title="Permanently Delete Item?"
          message={`Are you sure you want to permanently delete "${itemToDelete.name}"? This action cannot be undone and the item will be removed from the database forever.`}
          confirmLabel="Permanently Delete"
          onConfirm={handlePermanentDelete}
          onCancel={() => {
            setShowDeleteConfirm(false);
            setItemToDelete(null);
          }}
        />
      )}
    </div>
  );
}
