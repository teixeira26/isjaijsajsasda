import { bool, string } from 'prop-types';
import cn from 'classnames';

import { useEmptyFilesResult } from './hooks';

function EmptyResult({ hasSearchValue, name }) {
  const { Icon, title, subtitle, titleClassName, subtitleClassName, iconClassName } = useEmptyFilesResult(
    hasSearchValue,
    name
  );

  return (
    <div className="flex flex-row items-center justify-center">
      <Icon className={iconClassName} />
      <div className="flex flex-col">
        <h3 className={cn('mb-3 font-barlow text-xl font-bold leading-7', titleClassName)}>{title}</h3>
        <span className={cn('text-sm', subtitleClassName)}>{subtitle}</span>
      </div>
    </div>
  );
}

EmptyResult.propTypes = {
  hasSearchValue: bool,
  name: string
};

export default EmptyResult;
