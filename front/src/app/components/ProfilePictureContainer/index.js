import { bool, func, oneOf, string } from 'prop-types';

import ImageCropperModal from '#components/ImageCropperModal';
import ProfilePicture from '#components/ProfilePicture';
import { useModal } from '#hooks/useModal';
import { MODALS } from '#redux/Modal/constants';

function ProfilePictureContainer({
  picture,
  onOpenModal,
  pictureClassName,
  editButtonClassName,
  placeholderAvatar,
  onSuccessfulUpload,
  updateUser
}) {
  const { isOpen, closeModal, openModal } = useModal(MODALS.IMAGE_CROPPER);
  const handleOpenModal = () => {
    openModal();
    onOpenModal?.(MODALS.IMAGE_CROPPER);
  };

  return (
    <>
      <ProfilePicture
        picture={picture}
        onClickProfilePictureEdit={handleOpenModal}
        containerClassName={pictureClassName}
        editIconContainerClassName={editButtonClassName}
        placeholderAvatar={placeholderAvatar}
      />
      <ImageCropperModal
        isOpen={isOpen}
        handleCloseModal={closeModal}
        onSuccessfulUpload={onSuccessfulUpload}
        updateUser={updateUser}
      />
    </>
  );
}

ProfilePictureContainer.propTypes = {
  editButtonClassName: string,
  picture: string,
  pictureClassName: string,
  placeholderAvatar: oneOf(['svg', 'img']),
  updateUser: bool,
  onOpenModal: func,
  onSuccessfulUpload: func
};

export default ProfilePictureContainer;
