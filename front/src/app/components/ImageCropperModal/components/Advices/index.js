import i18next from 'i18next';
import { func } from 'prop-types';
import React from 'react';

import { baseButtonStyle } from '#components/StyledButton/styles';
import { IMAGE_EXTENSIONS } from '#constants/files';

import styles from './styles.module.scss';
import { TEXTS } from './constants';

function Advices({ handleAddFile }) {
  return (
    <div className={styles.disclaimerContainer}>
      <span className={styles.adviceTitle}>{i18next.t('ImageCropper:advice')}</span>
      <div className={styles.advicesContainer}>
        {TEXTS.map(({ text, ImgComponent }) => (
          <div key={text} className={styles.advice}>
            <div className={styles.iconContainer}>
              <ImgComponent className={styles.icon} />
            </div>
            <span className={styles.adviceText}>{text}</span>
          </div>
        ))}
      </div>

      <div className="mb-10 flex w-full items-center justify-center lg:fixed lg:bottom-5 lg:w-[97%]">
        <label
          className={baseButtonStyle({
            className: '!w-3/5 cursor-pointer text-center uppercase'
          })}
          htmlFor="upload-photo">
          {i18next.t('ImageCropper:addPhoto')}
        </label>
        <input
          type="file"
          id="upload-photo"
          accept={IMAGE_EXTENSIONS.join(', ')}
          className="hidden"
          onChange={handleAddFile}
        />
      </div>
    </div>
  );
}

Advices.propTypes = {
  handleAddFile: func
};

export default Advices;
