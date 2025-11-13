import { bool, string } from 'prop-types';
import cn from 'classnames';

function Label({ isShown, label, className }) {
  return (
    isShown && (
      <div
        className={cn(
          'bold absolute bottom-8 z-10 w-max -translate-x-2/4 rounded bg-neutral-700 p-1 text-sm text-white content-[""] after:absolute after:left-1/2 after:top-[calc(100%+4px)] after:-m-1 after:border-4 after:border-solid after:border-transparent after:border-t-neutral-700 after:content-[""]',
          className
        )}>
        {label}
      </div>
    )
  );
}

Label.propTypes = {
  className: string,
  isShown: bool,
  label: string
};

export default Label;
