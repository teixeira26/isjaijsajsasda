import ProfilePicture from '#components/ProfilePicture';
import { capitalizeEachFirstLetter } from '#utils/string';

import DefaultPicture from './DefaultPicture';

export const getProps = picture =>
  picture
    ? {
        Component: ProfilePicture,
        bottom: 'bottom-[5px]'
      }
    : {
        Component: DefaultPicture,
        bottom: '-bottom-1'
      };

export const getName = (fullName, name, surname) =>
  fullName ? capitalizeEachFirstLetter(fullName) : `${name} ${surname}`;
