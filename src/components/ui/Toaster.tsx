import React from 'react';
import { CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export function Toaster() {
  return (
    <div id="toaster" className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none"></div>
  );
}

export const toast = {
  success: (msg: string) => showToast(msg, 'success'),
  error: (msg: string) => showToast(msg, 'error'),
  info: (msg: string) => showToast(msg, 'info'),
};

function showToast(message: string, type: 'success' | 'error' | 'info') {
  const container = document.getElementById('toaster');
  if (!container) return;

  const el = document.createElement('div');
  el.className = `flex items-center gap-3 px-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-xl transition-all translate-x-8 opacity-0 pointer-events-auto min-w-[280px]`;
  
  const iconProps = { size: 20, className: type === 'success' ? 'text-emerald-500' : type === 'error' ? 'text-red-500' : 'text-blue-500' };
  const iconHtml = type === 'success' ? `<div class="${iconProps.className}">✅</div>` : type === 'error' ? `<div class="${iconProps.className}">❌</div>` : `<div class="${iconProps.className}">ℹ️</div>`;

  el.innerHTML = `
    ${iconHtml}
    <div class="flex-1 text-sm font-medium text-slate-700">${message}</div>
    <button class="text-slate-300 hover:text-slate-500" onclick="this.parentElement.remove()">✕</button>
  `;

  container.appendChild(el);
  
  // Animation
  requestAnimationFrame(() => {
    el.style.transform = 'translateX(0)';
    el.style.opacity = '1';
  });

  setTimeout(() => {
    el.style.transform = 'translateX(8px)';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 4000);
}
