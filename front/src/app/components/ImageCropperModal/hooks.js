import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { isImage, blobToFile, readFileData } from '#utils/file';
import FileActions from '#redux/File/actions';
import { CLOSING_ANIMATION_TIME } from '#constants/animations';

export const useImageCropperModal = (handleCloseModal, onSuccessfulUpload, updateUser) => {
  const [image, setImage] = useState();
  const [cropperInstance, setCropperInstance] = useState();
  const uploadImageLoading = useSelector(state => state.s3.uploadImageLoading);

  const dispatch = useDispatch();

  const handleAddFile = event => {
    const file = event?.target?.files?.[0];
    if (file && isImage(file)) {
      readFileData(file, reader => setImage({ name: file.name, result: reader.target?.result }));
    }
  };

  const resetOnClose = () =>
    setTimeout(() => {
      setImage(null);
      setCropperInstance(null);
    }, CLOSING_ANIMATION_TIME);

  const onSuccess = url => {
    resetOnClose();
    onSuccessfulUpload?.(url);
  };

  const handleImageUpload = () => {
    cropperInstance
      ?.getCroppedCanvas?.()
      ?.toBlob?.(blob =>
        dispatch(FileActions.uploadImage(blobToFile(blob, image.name), onSuccess, updateUser))
      );
  };

  const handleCancel = () => {
    resetOnClose();
    handleCloseModal();
  };

  return {
    image,
    setCropperInstance,
    uploadImageLoading,
    handleAddFile,
    handleImageUpload,
    handleCancel
  };
};
