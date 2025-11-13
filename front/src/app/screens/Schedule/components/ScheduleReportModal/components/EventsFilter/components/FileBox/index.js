import { func, shape } from 'prop-types';

import { FILE_STATUS_LABEL, STATUS_STYLES } from '#components/PJNTable/components/PJNRow/constants';
import StatusBadge from '#components/StatusBadge';
import Checkmark from '#components/Checkmark';

function FileBox({ legalCase, areChecked, onCheckCase }) {
  return (
    <div
      key={legalCase.id}
      className="flex h-22 w-full flex-row items-center justify-between rounded-xl border-2 border-solid border-neutral-300 p-4">
      <div className="flex flex-col gap-3">
        <StatusBadge
          className="!w-24"
          value={legalCase?.caseType?.typeFields?.status}
          statusLabel={FILE_STATUS_LABEL}
          statusStyles={STATUS_STYLES}
        />
        <h4 className="w-116 overflow-hidden text-ellipsis whitespace-nowrap font-barlow text-lg font-bold">
          {legalCase?.caseType?.typeFields?.cover}
        </h4>
      </div>
      <Checkmark
        checkboxClassName="cursor-pointer"
        isSelected={areChecked([legalCase?.id])}
        onClick={() => onCheckCase(legalCase?.id)}
      />
    </div>
  );
}

FileBox.propTypes = {
  areChecked: func,
  legalCase: shape({}),
  onCheckCase: func
};

export default FileBox;
