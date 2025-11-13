import { useRef } from 'react';
import { toast } from 'react-toastify';

import { ReactComponent as SuccessIcon } from '#assets/toast-success.svg';
import styles from '#scss/icons.scss';
import ToastMessage from '#components/ToastMessage';
import { TOAST_TYPES } from '#constants/toast';

export const useUbuntuToast = ({ type = TOAST_TYPES.SUCCESS, title, subtitle }) => {
  const toastId = useRef(null);
  const toastOptions = {
    icon: <SuccessIcon className={styles.toastIcon} />
  };
  const toastFunc = type === TOAST_TYPES.SUCCESS ? toast.success : toast.error;
  const showToast = () => {
    toastId.current = toastFunc(<ToastMessage title={title} subtitle={subtitle} />, toastOptions);
  };
  const hideToast = () => {
    toast.dismiss(toastId.current);
  };
  return { showToast, hideToast };
};
