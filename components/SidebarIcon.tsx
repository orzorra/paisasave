'use client';

export type SidebarNavIconKey =
  | 'today'
  | 'budgets'
  | 'goals'
  | 'insights'
  | 'settings';

interface SidebarIconProps {
  name: SidebarNavIconKey;
  className?: string;
}

export function SidebarIcon({ name, className = 'w-5 h-5' }: SidebarIconProps) {
  switch (name) {
    case 'today':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="16" cy="16" r="5.1" />
          <path d="M16 3.6v3M16 25.4v3M3.6 16h3M25.4 16h3M7.2 7.2l2.1 2.1M22.7 22.7l2.1 2.1M24.8 7.2l-2.1 2.1M9.3 22.7l-2.1 2.1" />
        </svg>
      );
    case 'budgets':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M5 9.2V7.7A2.7 2.7 0 0 1 7.7 5h16.6a2.7 2.7 0 0 1 2.7 2.7v1.5" />
          <rect x="4.5" y="9.2" width="23" height="17.3" rx="2.6" />
          <path d="M4.8 13h22.4M21.2 18.1h6.1v4.4h-6.1a2.2 2.2 0 0 1 0-4.4Z" />
          <circle cx="22.1" cy="20.3" r=".55" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'goals':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="14.2" cy="17.7" r="10.2" />
          <circle cx="14.2" cy="17.7" r="6.2" />
          <circle cx="14.2" cy="17.7" r="2.1" />
          <path d="m14.2 17.7 12-12M20.8 5.7h5.4v5.4" />
        </svg>
      );
    case 'insights':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M4.5 27h23" />
          <rect x="6.5" y="18.5" width="4.3" height="8.5" rx=".65" />
          <rect x="14" y="12.8" width="4.3" height="14.2" rx=".65" />
          <rect x="21.5" y="6" width="4.3" height="21" rx=".65" />
          <path d="m6.8 14.8 7-5.2 5.2 1.3 7.1-7M21.7 3.9h4.4v4.4" />
        </svg>
      );
    case 'settings':
      return (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path
            d="m13.2 3.8-.8 2.7a10.2 10.2 0 0 0-2.2 1.3l-2.7-.9-2.3 4 2 2a10 10 0 0 0 0 2.5l-2 2 2.3 4 2.7-.9a10.2 10.2 0 0 0 2.2 1.3l.8 2.7h4.6l.8-2.7a10.2 10.2 0 0 0 2.2-1.3l2.7.9 2.3-4-2-2a10 10 0 0 0 0-2.5l2-2-2.3-4-2.7.9a10.2 10.2 0 0 0-2.2-1.3l-.8-2.7Z"
            transform="translate(0 1) scale(1 .94)"
          />
          <circle cx="15.5" cy="16" r="4" />
        </svg>
      );
  }
}
