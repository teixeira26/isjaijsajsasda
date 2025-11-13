import { func, string, bool, node } from 'prop-types';
import { useRef, useEffect } from 'react';
import cn from 'classnames';

import { ReactComponent as CloseIcon } from '#assets/close2.svg';
import { useClickedOutside } from '#hooks/useClickedOutside';

function InteractiveTooltip({ isOpen, message, onClose, containerClassName, children }) {
  const ref = useRef();
  const clickedOutside = useClickedOutside(ref);

  useEffect(() => {
    if (clickedOutside) {
      onClose?.();
    }
  }, [clickedOutside]);

  return (
    <div className="relative">
      {children}
      {isOpen && (
        <div
          ref={ref}
          className={cn(
            'absolute z-50 flex -translate-x-2/4 flex-row items-center justify-center gap-1 rounded bg-neutral-700 p-2 content-[""] after:absolute after:left-1/2 after:top-[calc(100%+4px)] after:-m-1 after:border-4 after:border-solid after:border-transparent after:border-t-neutral-700 after:content-[""]',
            containerClassName
          )}>
          <span className="overflow-auto text-xs text-white">{message}</span>
          <CloseIcon className="mt h-[18px] w-[18px] cursor-pointer self-start" onClick={onClose} />
        </div>
      )}
    </div>
  );
}

InteractiveTooltip.propTypes = {
  children: node,
  containerClassName: string,
  isOpen: bool,
  message: string,
  onClose: func
};

export default InteractiveTooltip;
