import { string } from 'prop-types';
import cn from 'classnames';

function Subtitle({ firstText, secondText, className }) {
  return (
    <div className={cn('flex flex-col items-center justify-start gap-2 pb-9', className)}>
      <h2 className="flex flex-row items-center justify-center text-center font-barlow text-2xl font-bold text-primary-400">
        {firstText}
      </h2>
      {secondText && (
        <p className="flex flex-row items-center justify-center text-center text-base font-normal text-neutral-700">
          {secondText}
        </p>
      )}
    </div>
  );
}

Subtitle.propTypes = {
  className: string,
  firstText: string,
  secondText: string
};

export default Subtitle;
