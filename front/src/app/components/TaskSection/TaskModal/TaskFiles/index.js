import i18next from 'i18next';
import { func, shape, string } from 'prop-types';
import { useMemo } from 'react';

import { FIELDS } from '../constants';

import { isEmptyElement } from '#utils/array';
import { compareIds } from '#utils/object';
import { useDropDown } from '#hooks/useDropDown';

import File from './File';
import { useAddAttachments } from './hooks';
import FileHeader from './FilesHeader';

function TaskFiles({ mode, getValues, formState, ...formProps }) {
  const { isOpen, handleOpen, dropDownRef } = useDropDown();
  const errors = useMemo(() => formState?.errors?.[FIELDS.FILES]?.message, [formState]);

  const {
    ref,
    files,
    selectedValue,
    acceptedTypes,
    setFile,
    handleOnChange,
    deleteFile,
    downloadTaskFile,
    inputValueMapper,
    handleSelectOption
  } = useAddAttachments({
    name: FIELDS.FILES,
    mode,
    formProps: { getValues, ...formProps },
    handleOpen
  });

  return (
    <div className="flex h-1/2 w-full flex-col items-start justify-start">
      <div className="flex w-full flex-col items-start justify-start rounded border border-neutral-500">
        <FileHeader
          ref={dropDownRef}
          isOpen={isOpen}
          handleOpen={handleOpen}
          selectedValue={selectedValue}
          handleSelectOption={handleSelectOption}
        />
        <div className="flex h-44 w-full flex-col gap-y-1.5 overflow-auto p-2">
          {files?.map(({ id, ...props }, index) => {
            const hasError = errors?.some(compareIds(id));
            const messageError = hasError ? errors.find(compareIds(id))?.error : null;
            return (
              <File
                key={id}
                taskId={getValues(FIELDS.TASK)}
                index={index}
                setFile={setFile}
                deleteFile={deleteFile}
                inputValueMapper={() => inputValueMapper(props)}
                downloadFile={downloadTaskFile}
                hasError={hasError}
                messageError={messageError}
                {...props}
              />
            );
          })}
          <input className="hidden" type="file" ref={ref} onChange={handleOnChange} accept={acceptedTypes} />
        </div>
      </div>
      {!isEmptyElement(errors) && (
        <span className="w-full text-danger-300">{i18next.t('TaskModal:errorDescription')}</span>
      )}
    </div>
  );
}

TaskFiles.propTypes = {
  formState: shape({}),
  getValues: func,
  mode: string
};

export default TaskFiles;
