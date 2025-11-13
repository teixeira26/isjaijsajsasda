import { node, string } from 'prop-types';
import cn from 'classnames';

import { getFullNameFirstLetters } from '#models/user';

function DefaultPicture({ name, surname, className, contentClassName, children }) {
  return (
    <div className={cn('relative', className)}>
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-full bg-violet-100 text-[10px] font-extrabold',
          contentClassName
        )}>
        {getFullNameFirstLetters(name, surname)}
      </div>
      {children}
    </div>
  );
}

DefaultPicture.propTypes = {
  children: node,
  className: string,
  contentClassName: string,
  name: string,
  surname: string
};

export default DefaultPicture;
