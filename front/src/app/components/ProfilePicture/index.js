import React from 'react';
import cn from 'classnames';
import { func, node, oneOf, string } from 'prop-types';

import avatarIcon from '#assets/avatar.svg';
import addIcon from '#assets/add.svg';
import editIcon from '#assets/edit2.svg';

import styles from './styles.module.scss';

function ProfilePicture({
  onClickProfilePictureEdit,
  picture,
  editIconContainerClassName,
  containerClassName,
  placeholderAvatar,
  pictureClassName,
  children
}) {
  return (
    <div className={cn(styles.container, containerClassName)}>
      <img
        className={cn(
          styles.profilePic,
          {
            [styles.editable]: !!onClickProfilePictureEdit
          },
          pictureClassName
        )}
        onClick={onClickProfilePictureEdit}
        src={picture || placeholderAvatar || avatarIcon}
      />
      {!!onClickProfilePictureEdit && (
        <button
          type="button"
          onClick={onClickProfilePictureEdit}
          className={cn(styles.editIconContainer, editIconContainerClassName)}>
          <img className={styles.editIcon} src={picture ? editIcon : addIcon} />
        </button>
      )}
      {children}
    </div>
  );
}

ProfilePicture.propTypes = {
  children: node,
  containerClassName: string,
  editIconContainerClassName: string,
  picture: string,
  pictureClassName: string,
  placeholderAvatar: oneOf(['svg', 'img']),
  onClickProfilePictureEdit: func
};

export default ProfilePicture;
