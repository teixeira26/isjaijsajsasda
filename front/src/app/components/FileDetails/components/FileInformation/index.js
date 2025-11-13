import { string } from 'prop-types';
import i18next from 'i18next';

import Select from '#components/Select';
import { TYPE } from '#components/Select/constants';
import StatusBadge from '#components/StatusBadge';
import { FILE_STATUS_LABEL, STATUS_STYLES } from '#components/PJNTable/components/PJNRow/constants';
import { isEmptyElement } from '#utils/array';
import { assigneesPropType, credentialsPropType } from '#propTypes/file';

import { getDefaultOption } from './utils';
import { SELECT_OPTIONS } from './constants';
import { useFindModal, useUpdateLegalCase } from './hooks';
import Detail from './components/Details';
import Credentials from './components/Credentials';
import FindCredential from './components/FindCredential';
import AssigneesSection from './components/AssigneesSection';

function FileInformation({
  jurisdiction,
  dependence,
  status,
  cover,
  part,
  fileState,
  assignees,
  legalCaseId,
  credentials
}) {
  const { updateData } = useUpdateLegalCase();
  const { setDisabled, findCredential, handleFindCredential, handleClickOutside } = useFindModal();
  return (
    <div className="mb-16 w-full rounded-lg border border-neutral-300">
      <div className="flex w-full flex-row gap-6 rounded-t-lg bg-neutral-100 px-6 pb-5 pt-6">
        <div className="flex flex-row items-center gap-2">
          <h className="text-sm font-bold">{`${i18next.t('FileDetails:fileState')}:`}</h>
          <StatusBadge
            value={status}
            statusStyles={STATUS_STYLES}
            statusLabel={FILE_STATUS_LABEL}
            itemContainer="flex flex-row justify-start"
            className="!h-auto !w-auto !max-w-max px-2 py-1"
          />
        </div>
        {!isEmptyElement(credentials) && (
          <div className="relative flex flex-row items-center gap-2">
            <h className="text-sm font-bold">{i18next.t('FileDetails:credentials')}</h>
            <Credentials credentials={credentials} onClick={handleFindCredential} />
            <FindCredential
              isOpen={findCredential}
              setDisabled={setDisabled}
              onClose={handleClickOutside}
              credentials={credentials}
              containerClassName="left-8 top-8"
            />
          </div>
        )}
        <AssigneesSection
          legalCaseId={legalCaseId}
          assignees={assignees}
          credentials={credentials}
          title={i18next.t('FileDetails:asignees')}
          containerClassName="-right-8 top-8"
        />
        <div />
      </div>
      <div className="flex w-full flex-col gap-7 border-y border-neutral-300 p-6">
        <Detail detail={i18next.t('FileDetails:cover')} description={cover} />
        <div className="flex w-full flex-row items-start gap-7 self-stretch">
          {Object.entries({ jurisdiction, dependence }).map(([key, value]) => (
            <Detail key={key} detail={i18next.t(`FileDetails:${key}`)} description={value} />
          ))}
        </div>
      </div>
      <div className="flex w-full flex-row items-start gap-7 self-stretch p-6">
        {Object.entries({ part, fileState }).map(([key, value]) => (
          <Select
            key={key}
            name={key}
            subLabel={i18next.t(`Inputs:${key}.label`)}
            subLabelClassName="font-bold text-sm mb-2"
            setValue={updateData}
            className="w-[360px] gap-7"
            selectClassName="w-full h-9 outline-1 outline-neutral-500"
            defaultValue={getDefaultOption(SELECT_OPTIONS[key], value)}
            type={TYPE.SINGLE_OPTION}
            options={SELECT_OPTIONS[key]}
            showError={false}
            placeholder={i18next.t(`Inputs:${key}.placeholder`)}
          />
        ))}
      </div>
    </div>
  );
}

FileInformation.propTypes = {
  assignees: assigneesPropType,
  cover: string,
  credentials: credentialsPropType,
  dependence: string,
  fileState: string,
  jurisdiction: string,
  legalCaseId: string,
  part: string,
  status: string
};

export default FileInformation;
