import i18next from 'i18next';
import { useForm } from 'react-hook-form';
import cn from 'classnames';

import googleIcon from '#assets/google-icon.svg';
import microsoftIcon from '#assets/microsoft-icon.svg';
import FieldController from '#components/FieldController';
import LoadingWrapper from '#components/LoadingWrapper';
import Button from '#components/Button';
import MappingFormInput from '#components/MappingFormInput';
import StyledButton from '#components/StyledButton';

import LoginBanner from './components/LoginBanner';
import LoginDivider from './components/LoginDivider';
import { EMAIL_VALIDATION } from './constants';
import { useLogin } from './hooks';
import styles from './styles.module.scss';
import LoginErrorModal from './components/LoginErrorModal';

function Login() {
  const { handleSubmit, control, watch, formState, register, getValues } = useForm();

  const {
    onSubmit,
    googleLogIn,
    microsoftLogIn,
    checkEmailLoading,
    isRedirecting,
    signInParamsLoading,
    email,
    error
  } = useLogin();

  return (
    <div className={styles.container}>
      <LoadingWrapper loading={email || checkEmailLoading || signInParamsLoading || isRedirecting}>
        <form onSubmit={handleSubmit(onSubmit)} className={styles.loginContainer}>
          <LoginBanner />
          <div className={styles.form}>
            <div className={cn(styles.loginTitle, 'mb-2')}>{i18next.t('Login:formTitle')}</div>
            <Button className={cn(styles.google, 'mb-1')} onClick={googleLogIn}>
              <img src={googleIcon} className="mr-4 h-5 w-5" />
              {i18next.t('Login:signInWithGoogle')}
            </Button>
            <Button className={styles.google} onClick={microsoftLogIn}>
              <img src={microsoftIcon} className="mr-4 h-5 w-5" />
              {i18next.t('Login:signInWithMicrosoft')}
            </Button>
            <LoginDivider />
            <FieldController
              id="email"
              control={control}
              required
              register={register}
              rules={EMAIL_VALIDATION}
              component={MappingFormInput}
              label={i18next.t('Login:email')}
              showError={false}
              watch={watch}
              getValues={getValues}
              formState={formState}
              showIcon={false}
              placeholder={i18next.t('Login:emailPlaceholder')}
            />
          </div>
          <StyledButton type="submit" className="!w-[310px] sm:!w-full">
            {i18next.t('Login:signIn')}
          </StyledButton>
        </form>
      </LoadingWrapper>
      {error && <LoginErrorModal error={error} />}
    </div>
  );
}

export default Login;
