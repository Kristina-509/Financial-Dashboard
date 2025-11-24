import { supabase } from './supabase';

export interface BillNotification {
  id: string;
  title: string;
  message: string;
  type: 'overdue' | 'due_soon' | 'due_today';
  amount: number;
  dueDate: Date;
  expenseId: string;
  expenseDescription: string;
  read: boolean;
  createdAt: Date;
}

class NotificationService {
  private notifications: BillNotification[] = [];
  private listeners: Array<(notifications: BillNotification[]) => void> = [];

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }

  async showNotification(notification: BillNotification): Promise<void> {
    const hasPermission = await this.requestPermission();
    if (!hasPermission) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: preferences } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!preferences?.enabled || !preferences?.browser_enabled) return;

    if (notification.type === 'overdue' && !preferences.overdue_enabled) return;
    if (notification.type === 'due_soon' && !preferences.due_soon_enabled) return;

    const options: NotificationOptions = {
      body: notification.message,
      icon: '/image.png',
      badge: '/image.png',
      tag: notification.id,
      requireInteraction: notification.type === 'overdue',
      data: {
        expenseId: notification.expenseId,
        type: notification.type,
      },
    };

    try {
      const browserNotification = new Notification(notification.title, options);

      browserNotification.onclick = () => {
        window.focus();
        browserNotification.close();
      };
    } catch (error) {
      console.error('Failed to show notification:', error);
    }
  }

  async checkUpcomingBills(): Promise<BillNotification[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];

      const { data: preferences } = await supabase
        .from('notification_preferences')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (!preferences?.enabled) return [];

      const { data: expenses } = await supabase
        .from('expenses')
        .select('*')
        .eq('user_id', user.id);

      if (!expenses) return [];

      const notifications: BillNotification[] = [];
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const dueSoonDays = preferences.due_soon_days || 7;

      for (const expense of expenses) {
        const frequency = expense.frequency?.toLowerCase();

        if (frequency === 'monthly' && expense.start_date) {
          const dueDay = expense.due_date ? parseInt(expense.due_date) : 1;
          const currentMonth = today.getMonth();
          const currentYear = today.getFullYear();

          const dueDate = new Date(currentYear, currentMonth, Math.min(dueDay, new Date(currentYear, currentMonth + 1, 0).getDate()));

          if (expense.end_date) {
            const expenseEndDate = new Date(expense.end_date);
            if (dueDate > expenseEndDate) continue;
          }

          const { data: instances } = await supabase
            .from('expense_instances')
            .select('*')
            .eq('expense_id', expense.id)
            .eq('instance_date', dueDate.toISOString().split('T')[0])
            .maybeSingle();

          if (instances?.paid) continue;

          const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          let notificationType: 'overdue' | 'due_soon' | 'due_today' = 'due_soon';
          let title = '';
          let message = '';

          if (daysUntilDue < 0) {
            if (!preferences.overdue_enabled) continue;
            notificationType = 'overdue';
            title = '⚠️ Overdue Bill';
            message = `${expense.description} was due ${Math.abs(daysUntilDue)} days ago. Amount: $${expense.amount}`;
          } else if (daysUntilDue === 0) {
            notificationType = 'due_today';
            title = '📅 Bill Due Today';
            message = `${expense.description} is due today. Amount: $${expense.amount}`;
          } else if (daysUntilDue <= dueSoonDays) {
            if (!preferences.due_soon_enabled) continue;
            notificationType = 'due_soon';
            title = '🔔 Upcoming Bill';
            message = `${expense.description} is due in ${daysUntilDue} days. Amount: $${expense.amount}`;
          } else {
            continue;
          }

          notifications.push({
            id: `${expense.id}-${dueDate.getTime()}`,
            title,
            message,
            type: notificationType,
            amount: expense.amount,
            dueDate,
            expenseId: expense.id,
            expenseDescription: expense.description,
            read: false,
            createdAt: new Date(),
          });
        }

        if (frequency === 'yearly' && expense.due_date) {
          const originalDueDate = new Date(expense.due_date);
          const currentYear = today.getFullYear();
          const dueDate = new Date(currentYear, originalDueDate.getMonth(), originalDueDate.getDate());

          if (dueDate < today) {
            dueDate.setFullYear(currentYear + 1);
          }

          if (expense.end_date) {
            const expenseEndDate = new Date(expense.end_date);
            if (dueDate > expenseEndDate) continue;
          }

          const { data: instances } = await supabase
            .from('expense_instances')
            .select('*')
            .eq('expense_id', expense.id)
            .eq('instance_date', dueDate.toISOString().split('T')[0])
            .maybeSingle();

          if (instances?.paid) continue;

          const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          if (daysUntilDue <= dueSoonDays) {
            let notificationType: 'overdue' | 'due_soon' | 'due_today' = 'due_soon';
            let title = '';
            let message = '';

            if (daysUntilDue === 0) {
              notificationType = 'due_today';
              title = '📅 Bill Due Today';
              message = `${expense.description} is due today. Amount: $${expense.amount}`;
            } else {
              if (!preferences.due_soon_enabled) continue;
              notificationType = 'due_soon';
              title = '🔔 Upcoming Bill';
              message = `${expense.description} is due in ${daysUntilDue} days. Amount: $${expense.amount}`;
            }

            notifications.push({
              id: `${expense.id}-${dueDate.getTime()}`,
              title,
              message,
              type: notificationType,
              amount: expense.amount,
              dueDate,
              expenseId: expense.id,
              expenseDescription: expense.description,
              read: false,
              createdAt: new Date(),
            });
          }
        }

        if (frequency === 'one-time' && expense.due_date) {
          const dueDate = new Date(expense.due_date);

          const { data: instances } = await supabase
            .from('expense_instances')
            .select('*')
            .eq('expense_id', expense.id)
            .eq('instance_date', dueDate.toISOString().split('T')[0])
            .maybeSingle();

          if (instances?.paid) continue;

          const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          if (daysUntilDue <= dueSoonDays) {
            let notificationType: 'overdue' | 'due_soon' | 'due_today' = 'due_soon';
            let title = '';
            let message = '';

            if (daysUntilDue < 0) {
              if (!preferences.overdue_enabled) continue;
              notificationType = 'overdue';
              title = '⚠️ Overdue Bill';
              message = `${expense.description} was due ${Math.abs(daysUntilDue)} days ago. Amount: $${expense.amount}`;
            } else if (daysUntilDue === 0) {
              notificationType = 'due_today';
              title = '📅 Bill Due Today';
              message = `${expense.description} is due today. Amount: $${expense.amount}`;
            } else {
              if (!preferences.due_soon_enabled) continue;
              notificationType = 'due_soon';
              title = '🔔 Upcoming Bill';
              message = `${expense.description} is due in ${daysUntilDue} days. Amount: $${expense.amount}`;
            }

            notifications.push({
              id: `${expense.id}-${dueDate.getTime()}`,
              title,
              message,
              type: notificationType,
              amount: expense.amount,
              dueDate,
              expenseId: expense.id,
              expenseDescription: expense.description,
              read: false,
              createdAt: new Date(),
            });
          }
        }
      }

      notifications.sort((a, b) => {
        if (a.type === 'overdue' && b.type !== 'overdue') return -1;
        if (a.type !== 'overdue' && b.type === 'overdue') return 1;
        if (a.type === 'due_today' && b.type !== 'due_today') return -1;
        if (a.type !== 'due_today' && b.type === 'due_today') return 1;
        return a.dueDate.getTime() - b.dueDate.getTime();
      });

      this.notifications = notifications;
      this.notifyListeners();

      return notifications;
    } catch (error) {
      console.error('Error checking upcoming bills:', error);
      return [];
    }
  }

  getNotifications(): BillNotification[] {
    return this.notifications;
  }

  getUnreadCount(): number {
    return this.notifications.filter(n => !n.read).length;
  }

  markAsRead(notificationId: string): void {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.notifyListeners();
    }
  }

  markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    this.notifyListeners();
  }

  subscribe(listener: (notifications: BillNotification[]) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.notifications));
  }

  async startPeriodicCheck(intervalMinutes: number = 60): Promise<void> {
    await this.checkUpcomingBills();

    const lastShownKey = 'lastNotificationShown';
    const lastShown = localStorage.getItem(lastShownKey);
    const now = Date.now();

    if (!lastShown || now - parseInt(lastShown) > 1000 * 60 * 60 * 6) {
      for (const notification of this.notifications.slice(0, 3)) {
        if (!notification.read) {
          await this.showNotification(notification);
        }
      }
      localStorage.setItem(lastShownKey, now.toString());
    }

    setInterval(async () => {
      await this.checkUpcomingBills();
    }, intervalMinutes * 60 * 1000);
  }
}

export const notificationService = new NotificationService();
