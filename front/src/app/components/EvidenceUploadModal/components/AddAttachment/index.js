import { bool, func, shape, string } from 'prop-types';

import RadioGroup from '#components/RadioGroup';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';

import { ADD_ATTACHMENT_OPTIONS } from './constants';
import { useAddAttachment } from './hooks';
import styles from './styles.module.scss';
import { getComponent } from './utils';

function AddAttachment({ name, isDigitalDocument, getRequestParamsQuery, ...formProps }) {
  const {
    modalData: { mode }
  } = useModal(MODALS.EVIDENCE_UPLOAD_MODAL);
  const { isSelected, file, setFile, optionSelected, setOptionSelected } = useAddAttachment({
    name,
    formProps
  });

  return (
    <div className={styles.container}>
      <RadioGroup
        className={styles.radioGroup}
        onChange={setOptionSelected}
        options={Object.values(ADD_ATTACHMENT_OPTIONS)}
        defaultOption={optionSelected}
      />
      {
        getComponent({ isSelected, file, setFile, mode, isDigitalDocument, getRequestParamsQuery })?.[
          optionSelected?.value
        ]
      }
    </div>
  );
}

AddAttachment.propTypes = {
  formProps: shape({}),
  getRequestParamsQuery: func,
  isDigitalDocument: bool,
  name: string
};

export default AddAttachment;
