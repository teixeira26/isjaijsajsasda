import { bool, func, instanceOf, number, string } from 'prop-types';
import cn from 'classnames';
import i18next from 'i18next';

import { ReactComponent as Document } from '#assets/document.svg';
import { ReactComponent as Image } from '#assets/image.svg';
import { ReactComponent as Error } from '#assets/error.svg';
import IconButton from '#components/IconButton';
import Input from '#components/BasicInput';
import { buildDateDDMM } from '#utils/date';
import { isImage } from '#utils/file';
import { deleteLastItem } from '#utils/array';

import { getButtons } from './utils';

function File({
  file,
  index,
  taskId,
  setFile,
  deleteFile,
  downloadFile,
  inputValueMapper,
  hasError,
  messageError
}) {
  const buttons = () => {
    const fileButtons = getButtons({ index, taskId, file, hasError, deleteFile, downloadFile });
    return hasError || !file?.url ? deleteLastItem(fileButtons) : fileButtons;
  };
  const FileIcon = isImage(file) ? Image : Document;
  return (
    <div className="flex h-10 w-full flex-row items-center justify-start">
      <div
        className={cn(
          'flex h-full cursor-default flex-row items-center justify-start rounded p-2',
          hasError && 'bg-danger-50'
        )}>
        <div className="flex h-8 w-8 flex-row items-center justify-center">
          {hasError ? <Error className="h-5 w-5" /> : <FileIcon />}
        </div>
        <Input
          value={inputValueMapper(file)}
          disabled
          onChange={setFile}
          containerClass="!max-w-7/10 !w-auto"
          inputClass={cn(
            'text-ellipsis text-sm font-bold pr-1 !max-w-7/10 !w-auto',
            hasError && 'text-danger-300'
          )}
          inputContainerClass="!border-0 !p-0"
        />
        <div className="w-20">
          {(file?.uploadDate || hasError) && (
            <span
              className={cn(
                'cursor-default overflow-hidden text-ellipsis whitespace-nowrap text-xs',
                hasError && 'text-danger-300'
              )}>
              {hasError
                ? messageError || i18next.t('TaskModal:uploadError')
                : buildDateDDMM(new Date(file?.uploadDate), i18next.t('Dates:of'))}
            </span>
          )}
        </div>
      </div>
      <div className="ml-2 flex h-full flex-row items-center">
        {buttons().map(({ id, Icon, ...props }) => (
          <IconButton key={id} {...props}>
            <Icon />
          </IconButton>
        ))}
      </div>
    </div>
  );
}

File.propTypes = {
  deleteFile: func,
  downloadFile: func,
  file: instanceOf(File),
  hasError: bool,
  index: number,
  inputValueMapper: func,
  messageError: string,
  setFile: func,
  taskId: string,
  uploadFile: func
};

File.defaultProps = {
  hasError: false
};

export default File;
