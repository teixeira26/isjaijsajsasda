import { string } from 'prop-types';
import cn from 'classnames';

export function Spinner({ className, ...props }) {
  return (
    <div
      className={cn(
        'inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-primary-300 border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]',
        className
      )}
      role="status"
      {...props}
    />
  );
}

Spinner.propTypes = {
  className: string
};
