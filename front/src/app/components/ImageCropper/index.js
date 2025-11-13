import React, { useRef } from 'react';
import { Cropper } from 'react-cropper';
import 'cropperjs/dist/cropper.css';
import { func, string } from 'prop-types';

import styles from './styles.module.scss';

function ImageCropper({ src, onInitialized }) {
  const cropperRef = useRef(null);

  return (
    <div className={styles.container}>
      <Cropper
        className={styles.cropper}
        preview={`.${styles.preview}`}
        ref={cropperRef}
        src={src}
        initialAspectRatio={1}
        background={false}
        zoomable={false}
        aspectRatio={1}
        minCropBoxHeight={100}
        minCropBoxWidth={100}
        onInitialized={onInitialized}
      />
      <div className={styles.preview} />
    </div>
  );
}

ImageCropper.propTypes = {
  src: string,
  onInitialized: func
};

export default ImageCropper;
