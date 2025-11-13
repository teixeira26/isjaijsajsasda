import i18next from 'i18next';

import { ASSIGNEE_STYLES, MAX_ASSIGNEES } from './components/Assignees/constants';

export const getDefaultOption = (options, value) => options.find(option => option.value === value);

export const getOptions = (resource, optionsIDs) =>
  Object.values(optionsIDs).map(optionID => {
    const label = i18next.t(`${resource}:${optionID}`);
    return {
      label,
      value: optionID
    };
  });

export const trasnformData = (data = {}) => ({
  caseType: {
    typeFields: {
      ...data
    }
  }
});

export const mapAssigneesProps = assignees =>
  assignees?.map((assignee, index) => {
    const { zIndex = '', marginLeft = '' } = index < MAX_ASSIGNEES && ASSIGNEE_STYLES[index];
    return {
      className: `relative ${zIndex} w-[1.53rem] h-[1.53rem] flex flex-col items-center justify-center`,
      contentClassName: `absolute w-[1.53rem] h-[1.53rem] ${marginLeft}`,
      containerClassName: `relative ${zIndex} !w-6 !h-6 !m-0`,
      pictureClassName: `absolute rounded-full !w-6 !h-6 ${marginLeft}`,
      ...assignee
    };
  });

export const handleSearchList = (disabled, searchList, setSearchList) =>
  disabled ? {} : searchList ? setSearchList(false) : setSearchList(true);
