import { cva } from 'class-variance-authority';

export const baseButtonStyle = cva(
  'flex w-44 flex-row items-center justify-center rounded-lg px-4 font-barlow text-lg font-bold focus:ring-1 focus:ring-primary-200 focus:ring-offset-3',
  {
    variants: {
      intent: {
        primary: 'bg-primary-300 stroke-white text-white hover:bg-primary-500',
        secondary:
          'border-sm border-solid border-primary-300 bg-white stroke-primary-300 text-primary-300 hover:border-primary-500 hover:bg-secondary-100 hover:stroke-primary-500 hover:text-primary-500',
        text: 'stroke-primary-300 text-primary-300 hover:stroke-primary-500 hover:text-primary-500'
      },
      size: {
        small: 'h-9',
        medium: 'h-14'
      }
    },
    defaultVariants: {
      intent: 'primary',
      size: 'small'
    }
  }
);
