import { cva } from 'class-variance-authority';

export const tabItemStyle = cva('rounded-t-xl', {
  variants: {
    selected: {
      true: 'bg-secondary-200',
      false: 'hover:bg-menu'
    }
  },
  defaultVariants: {
    selected: 'false'
  }
});
