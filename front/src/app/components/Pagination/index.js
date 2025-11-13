import { func, number } from 'prop-types';

import { ReactComponent as Arrow } from '#assets/arrow-down.svg';
import { ReactComponent as DoubleArrow } from '#assets/double-arrow.svg';

import { usePageInput } from './hooks';

const Pagintation = ({ currentPage, maxPage, nextPage, prevPage, jump }) => {
  const { value, onChange, onBlur } = usePageInput({ currentPage, maxValue: maxPage, jump });

  return (
    <div className="flex flex-row items-center gap-2 text-primary-500">
      <DoubleArrow className="h-4 w-4 cursor-pointer" onClick={() => jump(1)} />
      <Arrow className="h-6 w-6 rotate-90 cursor-pointer" onClick={prevPage} />
      <input
        className="h-9 w-12 rounded-md border border-solid border-primary-500 bg-white p-2 text-center font-bold"
        type="number"
        value={value}
        onChange={onChange}
        onBlur={onBlur}
      />
      <span className="bold text-sm text-neutral-700">/</span>
      <span className="p-1">{maxPage}</span>
      <Arrow className="h-6 w-6 -rotate-90 cursor-pointer" onClick={nextPage} />
      <DoubleArrow className="h-4 w-4 rotate-180 cursor-pointer" onClick={() => jump(maxPage)} />
    </div>
  );
};

Pagintation.propTypes = {
  currentPage: number,
  jump: func,
  maxPage: number,
  nextPage: func,
  prevPage: func
};

export default Pagintation;
