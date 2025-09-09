'use client';
import { useTheme } from 'next-themes';
import { Sun, Moon } from 'lucide-react';
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  return (
    <button className="p-2 rounded-lg hover:bg-slate-100" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      <Sun className="size-4" />
      <Moon className="size-4" />
    </button>
  );
}
