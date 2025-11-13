import React from 'react';
import { bool, func } from 'prop-types';

import CustomModal from '../CustomModal';
import ImageCropper from '../ImageCropper';
import ButtonsContainer from '../ButtonsContainer';

import { MODALS } from '#redux/Modal/constants';

import styles from './styles.module.scss';
import Advices from './components/Advices';
import { createCropperButtons } from './utils';
import { useImageCropperModal } from './hooks';

function ImageCropperModal({ isOpen, handleCloseModal, onSuccessfulUpload, updateUser = true }) {
  const { image, handleCancel, handleImageUpload, handleAddFile, uploadImageLoading, setCropperInstance } =
    useImageCropperModal(handleCloseModal, onSuccessfulUpload, updateUser);

  const buttons = createCropperButtons({ handleCancel, handleImageUpload, uploadImageLoading });

  return (
    <CustomModal
      modal={MODALS.IMAGE_CROPPER}
      isOpen={isOpen}
      className={styles.modal}
      overlayClassName={styles.overlay}
      onClose={handleCancel}>
      {image ? (
        <div className={styles.cropperContainer}>
          <ImageCropper src={image.result} onInitialized={cropper => setCropperInstance(cropper)} />
          <ButtonsContainer containerClassName={styles.buttonsContainer} buttons={buttons} />
        </div>
      ) : (
        <Advices handleAddFile={handleAddFile} handleCloseModal={handleCloseModal} />
      )}
    </CustomModal>
  );
}

ImageCropperModal.propTypes = {
  handleCloseModal: func,
  isOpen: bool,
  updateUser: bool,
  onSuccessfulUpload: func
};

export default ImageCropperModal;
