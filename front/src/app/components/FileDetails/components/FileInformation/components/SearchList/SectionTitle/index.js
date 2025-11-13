import { string } from 'prop-types';
import cn from 'classnames';

function SectionTitle({ title, className }) {
  return (
    <div
      className={cn('flex h-auto w-full flex-row items-center justify-start  px-4 py-2 text-sm', className)}>
      {title}
    </div>
  );
}
SectionTitle.propTypes = {
  className: string,
  title: string
};

export default SectionTitle;
