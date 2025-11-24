import { useState, useEffect } from 'react';
import { Bell, X, Check, AlertCircle, Clock, Calendar } from 'lucide-react';
import { notificationService, type BillNotification } from '../lib/notificationService';
import { formatCurrency } from '../lib/utils';

interface NotificationCenterProps {
  onClose: () => void;
}

export function NotificationCenter({ onClose }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<BillNotification[]>([]);

  useEffect(() => {
    setNotifications(notificationService.getNotifications());

    const unsubscribe = notificationService.subscribe((newNotifications) => {
      setNotifications(newNotifications);
    });

    return unsubscribe;
  }, []);

  const handleMarkAsRead = (notificationId: string) => {
    notificationService.markAsRead(notificationId);
  };

  const handleMarkAllAsRead = () => {
    notificationService.markAllAsRead();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'overdue':
        return <AlertCircle className="text-red-600" size={20} />;
      case 'due_today':
        return <Calendar className="text-orange-600" size={20} />;
      case 'due_soon':
        return <Clock className="text-blue-600" size={20} />;
      default:
        return <Bell className="text-slate-600" size={20} />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'overdue':
        return 'border-red-200 bg-red-50';
      case 'due_today':
        return 'border-orange-200 bg-orange-50';
      case 'due_soon':
        return 'border-blue-200 bg-blue-50';
      default:
        return 'border-slate-200 bg-slate-50';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4">
      <div
        className="fixed inset-0 bg-slate-900/20"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border-2 border-slate-200 max-h-[80vh] flex flex-col">
        <div className="p-4 border-b-2 border-slate-200 flex items-center justify-between bg-gradient-to-r from-blue-500 to-cyan-500">
          <div className="flex items-center gap-3">
            <Bell className="text-white" size={24} />
            <div>
              <h3 className="text-lg font-bold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <p className="text-sm text-white/90">{unreadCount} unread</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                className="px-3 py-1.5 text-sm font-medium text-white hover:bg-white/20 rounded-lg transition-colors flex items-center gap-1"
              >
                <Check size={16} />
                Mark all read
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="text-white" size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="mx-auto text-slate-300 mb-3" size={48} />
              <p className="text-slate-500 font-medium">No notifications</p>
              <p className="text-sm text-slate-400 mt-1">You're all caught up!</p>
            </div>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 rounded-lg border-2 transition-all ${
                  getNotificationColor(notification.type)
                } ${notification.read ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-semibold text-slate-900 text-sm">
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <button
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="flex-shrink-0 p-1 hover:bg-white/50 rounded transition-colors"
                          title="Mark as read"
                        >
                          <Check size={16} className="text-slate-600" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 mt-1">{notification.message}</p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-slate-600">
                      <span>Due: {formatDate(notification.dueDate)}</span>
                      <span>•</span>
                      <span className="font-semibold">{formatCurrency(notification.amount)}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t-2 border-slate-200 bg-slate-50">
          <p className="text-xs text-slate-600 text-center">
            Notifications are checked hourly and shown for upcoming bills
          </p>
        </div>
      </div>
    </div>
  );
}
