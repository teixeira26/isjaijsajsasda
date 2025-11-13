import { node, string } from 'prop-types';
import cn from 'classnames';

import { getName, getProps } from './utils';

function Assignee({ picture, fullName, name, surname, className, SectionComponent, children, ...props }) {
  const { Component } = getProps(picture);

  return (
    <button
      type="button"
      className={cn('flex h-11 w-full flex-row items-center justify-start gap-3 px-4 py-2', className)}
      {...props}>
      {SectionComponent ? (
        <SectionComponent {...props} />
      ) : (
        <Component
          name={name}
          surname={surname}
          picture={picture}
          contentClassName="h-7 w-7"
          pictureClassName="!h-7 !w-7"
          containerClassName="relative !h-11 !m-0">
          {children}
        </Component>
      )}
      <span className="text-left text-sm font-bold text-neutral-700">{getName(fullName, name, surname)}</span>
    </button>
  );
}

Assignee.propTypes = {
  children: node,
  className: string,
  fullName: string,
  name: string,
  picture: string,
  SectionComponent: node,
  surname: string
};

export default Assignee;
