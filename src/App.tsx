import { useState, useEffect } from 'react';
import { LayoutDashboard, Wallet, Receipt, PiggyBank, Calculator, FileText, LogOut, Calendar, CalendarDays, CreditCard, Settings as SettingsIcon, Menu, X, Bell } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { FinancialViews } from './components/FinancialViews';
import { BillManagement } from './components/BillManagement';
import { IncomeSourcesManager } from './components/IncomeSourcesManager';
import { ExpensesView } from './components/ExpensesView';
import { Settings } from './components/Settings';
import { SavingsCalculator } from './components/SavingsCalculator';
import { Analysis } from './components/Analysis';
import { Reports } from './components/Reports';
import { Auth } from './components/Auth';
import { NotificationCenter } from './components/NotificationCenter';
import { useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import { notificationService } from './lib/notificationService';

type Tab = 'dashboard' | 'financial' | 'bills' | 'income' | 'expenses' | 'savings' | 'analysis' | 'reports' | 'settings';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const saved = localStorage.getItem('activeTab');
    return (saved as Tab) || 'dashboard';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, loading, signOut } = useAuth();
  const [profile, setProfile] = useState<{ first_name?: string; last_name?: string; profile_photo_url?: string } | null>(null);
  const [hasSetInitialTab, setHasSetInitialTab] = useState(false);

  useEffect(() => {
    if (user && !hasSetInitialTab) {
      loadProfile();
      const saved = localStorage.getItem('activeTab');
      if (!saved) {
        setActiveTab('dashboard');
        localStorage.setItem('activeTab', 'dashboard');
      }
      setHasSetInitialTab(true);
    }
  }, [user, hasSetInitialTab]);

  useEffect(() => {
    const handleProfileUpdate = () => {
      loadProfile();
    };

    window.addEventListener('profileUpdated', handleProfileUpdate);
    return () => window.removeEventListener('profileUpdated', handleProfileUpdate);
  }, [user]);

  useEffect(() => {
    if (user) {
      notificationService.startPeriodicCheck(60);

      const unsubscribe = notificationService.subscribe((notifications) => {
        setUnreadCount(notifications.filter(n => !n.read).length);
      });

      return unsubscribe;
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (data) {
        setProfile(data);
      }
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <Auth />
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard' as Tab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'financial' as Tab, label: 'Financial Views', icon: Calendar },
    { id: 'bills' as Tab, label: 'Bill Manager', icon: CreditCard },
    { id: 'income' as Tab, label: 'Income Manager', icon: Wallet },
    { id: 'expenses' as Tab, label: 'Expense Manager', icon: Receipt },
    { id: 'savings' as Tab, label: 'Savings', icon: PiggyBank },
    { id: 'analysis' as Tab, label: 'Analysis', icon: Calculator },
    { id: 'reports' as Tab, label: 'Reports', icon: FileText },
    { id: 'settings' as Tab, label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-40 print:hidden">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
              >
                {sidebarOpen ? <X size={24} className="text-slate-700" /> : <Menu size={24} className="text-slate-700" />}
              </button>
              <img src="/image.png" alt="Budget Icon" className="w-10 h-10" />
              <div>
                <h1 className="text-xl font-bold text-slate-900">Financial Dashboard</h1>
                <p className="text-xs text-slate-500 hidden sm:block">Personal Budgeting & Analysis</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setNotificationCenterOpen(true)}
                className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Bell size={20} className="text-slate-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center border-2 border-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              <div className="flex items-center gap-2">
                {profile?.profile_photo_url ? (
                  <img
                    src={profile.profile_photo_url}
                    alt="Profile"
                    className="w-8 h-8 rounded-full object-cover border-2 border-slate-200 shadow-md"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-semibold text-sm shadow-md">
                    {profile?.first_name && profile?.last_name
                      ? `${profile.first_name[0]}${profile.last_name[0]}`.toUpperCase()
                      : user?.email?.slice(0, 2).toUpperCase() || 'U'}
                  </div>
                )}
                <span className="text-sm text-slate-700 hidden md:block font-medium">
                  {profile?.first_name && profile?.last_name
                    ? `${profile.first_name} ${profile.last_name}`
                    : user?.email}
                </span>
              </div>
              <button
                onClick={() => signOut()}
                className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-all duration-200"
              >
                <LogOut size={18} />
                <span className="font-medium hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className={`fixed lg:sticky top-16 left-0 h-[calc(100vh-4rem)] bg-white border-r border-slate-200 transition-all duration-300 z-30 print:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } w-64 flex-shrink-0 shadow-[4px_0_6px_-1px_rgba(0,0,0,0.1)]`}>
          <nav className="p-4 space-y-1 overflow-y-auto h-full">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    localStorage.setItem('activeTab', tab.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-[0_4px_6px_-1px_rgba(0,0,0,0.3)] border-2 border-black'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon size={20} className="flex-shrink-0" />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/50 z-20 lg:hidden top-16 print:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && <Dashboard />}
            {activeTab === 'financial' && <FinancialViews />}
            {activeTab === 'bills' && <BillManagement />}
            {activeTab === 'income' && <IncomeSourcesManager />}
            {activeTab === 'expenses' && <ExpensesView />}
            {activeTab === 'settings' && <Settings />}
            {activeTab === 'savings' && <SavingsCalculator />}
            {activeTab === 'analysis' && <Analysis />}
            {activeTab === 'reports' && <Reports />}
          </div>
        </main>
      </div>

      {notificationCenterOpen && (
        <NotificationCenter onClose={() => setNotificationCenterOpen(false)} />
      )}
    </div>
  );
}

export default App;
