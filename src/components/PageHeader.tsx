import { LucideIcon } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  description: string;
  icon?: LucideIcon;
}

export function PageHeader({ title, description, icon: Icon }: PageHeaderProps) {
  return (
    <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 rounded-2xl p-8 shadow-2xl border-2 border-black mb-6 hover:shadow-[0_25px_60px_rgba(0,0,0,0.6)] transition-all duration-300 overflow-hidden">
      <div className="flex items-center gap-4">
        {Icon && <Icon size={40} className="text-white flex-shrink-0" />}
        <div>
          <h1 className="text-4xl font-extrabold text-white tracking-tight break-words" style={{ fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', textShadow: '2px 2px 4px rgba(0,0,0,0.8)' }}>
            {title}
          </h1>
          <p className="text-white/95 mt-2 text-lg font-medium break-words" style={{ fontFamily: 'Arial Rounded MT Bold, Arial, sans-serif', textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}>
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
