import i18next from 'i18next';
import { bool, shape, string } from 'prop-types';
import cn from 'classnames';

import questionIcon from '#assets/question-mark.svg';
import workspaceAvatar from '#assets/workspace-placeholder.svg';
import { useHover } from '#hooks/useHover';
import { ROLES } from '#constants/users';

function WorkspaceInfo({ className, workspace, role, hideMembers }) {
  const [isShown, setIsShown] = useHover();
  return (
    <div
      className={cn(
        'flex w-full flex-row items-center justify-start gap-4 rounded-lg border border-solid border-neutral-200 p-10',
        className
      )}>
      <img
        className="h-20 w-20 rounded-full"
        src={workspace?.picture || workspaceAvatar}
        alt="workspace-logo"
      />
      <div className="flex flex-col items-start justify-center">
        <h4 className={cn('font-barlow text-lg font-bold text-neutral-700', hideMembers ? 'mb-3' : 'mb-1')}>
          {workspace?.name}
        </h4>
        {!hideMembers && (
          <p className="font-regular mb-3 text-sm text-neutral-400">
            {i18next.t('WorkspaceInfo:members', { count: workspace?.members?.length })}
          </p>
        )}
        <div className="flex flex-row gap-x-1">
          <p className="font-regular text-sm text-neutral-700">
            {i18next.t('WorkspaceInfo:yourRole')}
            <b>{i18next.t(`WorkspaceInfo:${role || ROLES.LAWYER}`)}</b>
          </p>
          <div
            onMouseEnter={setIsShown(true)}
            onMouseLeave={setIsShown(false)}
            className="relative flex flex-col items-center">
            <img src={questionIcon} className="max-w-none" />
            {isShown && (
              <div className='absolute left-1/2 top-0  z-10 mt-6 flex w-80 -translate-x-2/4 flex-col items-center rounded bg-neutral-700 p-3 text-sm text-white content-[""] after:absolute after:bottom-[calc(100%+4px)] after:left-1/2 after:-m-1 after:border-4 after:border-solid after:border-transparent after:border-b-neutral-700 after:content-[""]'>
                <span className="w-full whitespace-normal">
                  {i18next.t(`Workspace:tooltip${role || ROLES.LAWYER}`)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

WorkspaceInfo.propTypes = {
  className: string,
  hideMembers: bool,
  role: string,
  workspace: shape({})
};

export default WorkspaceInfo;
