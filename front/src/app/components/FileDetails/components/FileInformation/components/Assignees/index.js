import { number, string } from 'prop-types';
import i18next from 'i18next';
import cn from 'classnames';

import AssigneesAmount from '../AssigneesAmount';

import { getProps } from '#components/Assignee/utils';
import { useHover } from '#hooks/useHover';
import Label from '#components/Label';
import { assigneesPropType } from '#propTypes/file';

import { getAssigneesProps } from './utils';

function Assignees({
  assignees,
  maxAssignees,
  assigneesDisplayed,
  contentClassName,
  labelClassName,
  containerClassName,
  ...props
}) {
  const [isShown, setIsShown] = useHover();
  const { width, margin } = getAssigneesProps(assignees);

  return (
    <div
      className={cn(`relative ${margin} flex h-6 flex-row items-center justify-center`, containerClassName)}>
      <div
        className={`absolute z-50 h-6 ${width}`}
        onMouseEnter={setIsShown(true)}
        onMouseLeave={setIsShown(false)}
        {...props}
      />
      {assigneesDisplayed.map(({ id, picture, ...pictureProps }) => {
        const { Component } = getProps(picture);
        return <Component key={id} picture={picture} {...pictureProps} />;
      })}
      {assignees?.length > maxAssignees && (
        <AssigneesAmount contentClassName={contentClassName} amount={`${assignees?.length - maxAssignees}`} />
      )}
      <Label isShown={isShown} className={labelClassName} label={i18next.t('FileDetails:seeAll')} />
    </div>
  );
}

Assignees.propTypes = {
  assignees: assigneesPropType,
  assigneesDisplayed: assigneesPropType,
  containerClassName: string,
  contentClassName: string,
  labelClassName: string,
  maxAssignees: number
};

export default Assignees;
