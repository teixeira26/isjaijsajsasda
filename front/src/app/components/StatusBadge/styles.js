import { cva } from 'class-variance-authority';

export const statusBadgeStyle = cva(
  'bold flex h-6 w-36 flex-row items-center justify-center rounded px-1 text-sm text-neutral-700 text-ellipsis',
  {
    variants: {
      background: {
        green: 'bg-secondary-200',
        red: 'bg-danger-100',
        yellow: 'bg-warning-100',
        aqua: 'bg-aqua-100',
        violet: 'bg-violet-100',
        gray: 'bg-neutral-300'
      }
    },
    defaultVariants: {
      background: 'gray'
    }
  }
);
