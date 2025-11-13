import { string } from 'prop-types';
import cn from 'classnames';

import { useHover } from '#hooks/useHover';

function PartName({ name }) {
  const [isShown, setIsShown] = useHover();
  return (
    <div className="relative w-full" onMouseEnter={setIsShown(true)} onMouseLeave={setIsShown(false)}>
      <div className="text-uppercase cursor-default truncate">{name}</div>
      {isShown && (
        <div
          className={cn(
            'bold absolute bottom-8 left-14 z-10 h-auto w-auto max-w-max -translate-x-2/4 rounded bg-neutral-700 p-1 text-sm text-white content-[""]',
            'after:absolute after:left-1/2 after:top-[calc(100%+4px)] after:-m-1 after:border-4 after:border-solid  after:border-transparent after:border-t-neutral-700 after:content-[""]'
          )}>
          {name}
        </div>
      )}
    </div>
  );
}

PartName.propTypes = {
  name: string
};

export default PartName;
