import cn from 'classnames';
import { bool, string } from 'prop-types';

import { useHover } from '#hooks/useHover';
import Label from '#components/Label';

function AssigneesAmount({ amount, containerClassName, contentClassName, label, ...props }) {
  const [isShown, setIsShown] = useHover();
  return (
    <div className={cn('z-8 relative flex h-6 w-6 flex-col items-center justify-center', containerClassName)}>
      {label && (
        <div
          className="absolute z-50 h-6 w-6"
          onMouseEnter={setIsShown(true)}
          onMouseLeave={setIsShown(false)}
          {...props}
        />
      )}
      <div className={cn('h-6 w-6 rounded-full bg-neutral-300 text-center', contentClassName)}>
        <span className="mt-[0.3rem] cursor-default text-[10px] font-extrabold">{amount}</span>
      </div>
      {label && <Label isShown={isShown} className="left-[50%]" label={label} />}
    </div>
  );
}

AssigneesAmount.propTypes = {
  amount: string,
  containerClassName: string,
  contentClassName: string,
  disabled: bool,
  label: string
};

export default AssigneesAmount;
