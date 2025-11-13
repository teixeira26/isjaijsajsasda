import i18next from 'i18next';
import { number, string } from 'prop-types';

import { HEADERS, STATUS_COLOR } from './constants';

function TaskHeader({ status, amount }) {
  const { bgColor, borderColor } = STATUS_COLOR[status];
  return (
    <div
      className={`grid h-10 w-full grid-cols-[500px_180px_140px_120px_120px_48px] items-center justify-between border-b ${borderColor}`}>
      <div className="flex h-full flex-row items-center justify-start gap-4">
        <div className={`flex h-full w-60 flex-col items-center justify-center rounded-t-xl ${bgColor}`}>
          <span className="font-barlow text-lg font-bold leading-6 text-white">
            {i18next.t(`TaskStatus:${status}`)}
          </span>
        </div>
        <span>{i18next.t('TaskHeaders:task', { count: amount })}</span>
      </div>
      {HEADERS.map(({ id, label }) => (
        <span className="text-center" key={id}>
          {label}
        </span>
      ))}
    </div>
  );
}

TaskHeader.propTypes = {
  amount: number,
  status: string
};

export default TaskHeader;
