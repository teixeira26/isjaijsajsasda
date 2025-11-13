import i18next from 'i18next';
import { bool, func, string } from 'prop-types';

import { ReactComponent as AttachmentIcon } from '#assets/paperclip.svg';
import IconButton from '#components/IconButton';
import Options from '#components/Select/components/SingleOption/components/Options';

import { OPTIONS } from './constants';

function FileHeader({ ref, isOpen, handleOpen, selectedValue, handleSelectOption }) {
  return (
    <div className="flex h-14 w-full flex-row items-center justify-between rounded bg-neutral-50 px-4 py-3 ">
      <h3 className="font-barlow text-xl font-bold">{i18next.t('TaskModal:files')}</h3>
      <div className="relative flex w-56 flex-row items-center justify-end gap-x-2">
        <div className="text-sm text-neutral-700">{i18next.t('TaskModal:maxSize')}</div>
        <IconButton onClick={handleOpen} disabled={isOpen} label={i18next.t('TaskModal:uploadFile')}>
          <AttachmentIcon />
        </IconButton>
        {isOpen && (
          <Options
            optionsContainerClassName="!z-50 !w-52 !top-10 !rounded-md bg-white !border-0 !shadow-md"
            dropDownRef={ref}
            handleSelectOption={handleSelectOption}
            selectedValue={selectedValue}
            filteredOptions={OPTIONS}
          />
        )}
      </div>
    </div>
  );
}

FileHeader.propTypes = {
  handleOpen: func,
  handleSelectOption: func,
  isOpen: bool,
  ref: string,
  selectedValue: string
};

export default FileHeader;
