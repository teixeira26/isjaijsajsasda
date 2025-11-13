import i18next from 'i18next';
import cn from 'classnames';

import { isSingleOption } from '#models/select';

import styles from './styles.module.scss';

export const mapToOptions = (values, labelMapper = value => value, valueMapper = value => value) =>
  Object.entries(values).map(([key, value]) => ({
    value: valueMapper(key, value),
    label: labelMapper(key, value)
  }));

export const getSelectStyles = ({ selectClassName, isOpen, error, isSmall, showBorder, disabled, type }) =>
  cn(
    'relative box-border flex w-full appearance-none flex-row items-center justify-between rounded-md p-4 outline outline-1 outline-neutral-500',
    {
      'z-20 !outline-[1.5px]': isOpen,
      '!outline-primary-300': isOpen && !error,
      'h-14': !selectClassName && !isSmall,
      'h-9': !selectClassName && isSmall,
      '!outline-danger-300': error && showBorder,
      '!cursor-default opacity-50 outline-[#808080]': disabled,
      'before:absolute before:-left-[1.5px] before:top-3 before:-z-10 before:h-full before:w-[calc(100%+3px)] before:border-x-[1.5px] before:border-solid before:border-primary-300':
        isOpen && isSingleOption(type)
    },
    selectClassName
  );

export const getIconClassName = ({ iconClassName, disabled, isOpen, error, type }) =>
  isSingleOption(type)
    ? cn('h-6 w-6 stroke-neutral-700 cursor-pointer', iconClassName, {
        [styles.disabled]: disabled,
        [styles.rotate]: isOpen,
        '[&>path]:!fill-danger-300': !!error && !isOpen
      })
    : cn('h-6 w-6 stroke-neutral-700');

export const mapToOption = (value, translationKey) => ({
  value,
  label: translationKey ? i18next.t(`${translationKey}:${value}`) : value
});
