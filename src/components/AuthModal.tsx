import React from 'react';
import { X } from 'lucide-react';
import { AuthCard } from './AuthCard';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  redirectPath?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({ open, onClose, redirectPath }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-20 p-2 rounded-full bg-neutral-100 hover:bg-neutral-200 text-[#171717] transition"
          aria-label="Close sign-in modal"
        >
          <X className="w-4 h-4" />
        </button>
        <AuthCard
          redirectPath={redirectPath}
          onSuccess={onClose}
          subtitle="Sign in or create an account to save your delivery details & order history."
        />
      </div>
    </div>
  );
};
