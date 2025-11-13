import { string } from 'prop-types';
import cn from 'classnames';

import CustomModal from '../CustomModal';

function UbuntuModal({ className, children, ...props }) {
  return (
    <CustomModal
      className={cn(
        '!overflow-visible rounded-lg !border-t-8 !border-solid !border-primary-300 px-8 shadow-modal',
        className
      )}
      headerClassName="flex flex-row !justify-end !m-0"
      {...props}>
      {children}
    </CustomModal>
  );
}

UbuntuModal.propTypes = {
  className: string
};

export default UbuntuModal;
