import { cva } from 'class-variance-authority';

export const badgeStyle = cva(
  'flex h-8 max-w-full flex-row items-center gap-2 rounded-[4px] fill-neutral-700 !stroke-neutral-700 py-2 px-3 m-1 text-neutral-700',
  {
    variants: {
      intent: {
        green: 'bg-success-100',
        gray: 'bg-neutral-200',
        error:
          'border border-solid border-danger-300 bg-white fill-danger-300 !stroke-danger-300 text-danger-300'
      }
    },
    defaultVariants: {
      intent: 'green'
    }
  }
);
