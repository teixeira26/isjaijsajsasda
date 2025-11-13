import { func, bool, shape, string } from 'prop-types';
import React from 'react';

import CustomModal from '../CustomModal';

import ContactField from './components/ContactField';
import styles from './styles.module.scss';
import { getContactFields } from './utils';

function ContactModal({ isOpen, handleCloseModal, userToContact, title }) {
  return (
    <CustomModal isOpen={isOpen} onClose={handleCloseModal} className={styles.modalContainer} title={title}>
      <div className={styles.container}>
        <div className={styles.contactFieldsContainer}>
          {getContactFields(userToContact).map(({ name, ...otherFieldProps }) => (
            <ContactField key={name} name={name} {...otherFieldProps} />
          ))}
        </div>
      </div>
    </CustomModal>
  );
}

ContactModal.propTypes = {
  handleCloseModal: func,
  isOpen: bool,
  title: string,
  userToContact: shape
};

export default ContactModal;
