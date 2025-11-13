import { cva } from 'class-variance-authority';

export const alertBannerStyle = cva(
  'flex flex-row h-16 w-full items-center justify-center gap-4 border border-solid rounded-xl',
  {
    variants: {
      intent: {
        success: 'bg-success-50 border-success-300',
        warning: 'bg-warning-50 border-warning-300'
      }
    },
    defaultVariants: {
      intent: 'success'
    }
  }
);
