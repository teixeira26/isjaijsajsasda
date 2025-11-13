import { useState, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import i18next from 'i18next';

import { useMount } from '#hooks/useMount';
import { EMAIL_REGEX } from '#constants/regex';
import { ROLES } from '#constants/users';
import { isEmptyElement } from '#utils/array';
import { isEnterValidation } from '#utils/validations';
import { INPUT_EMAIL } from '#models/workspace';

export const useMultipleRoleEmailInput = ({
  register,
  setValue,
  name,
  watch,
  setSubmitText,
  onEnterValidation,
  setError
}) => {
  const [role, setRole] = useState(ROLES.ADMIN);
  const emails = watch(name) || [];

  const options = useMemo(
    () => [
      { value: ROLES.ADMIN, label: i18next.t('LawyerOnboarding:admin') },
      { value: ROLES.LAWYER, label: i18next.t('LawyerOnboarding:lawyer') }
    ],
    []
  );

  useMount(() => {
    register(name);
  });

  const onEnterCondition = event =>
    isEnterValidation(event) &&
    EMAIL_REGEX.test(event.target.value) &&
    !emails.some(({ email }) => email === event.target.value);

  const onEnter = event => {
    if (isEnterValidation(event)) {
      event.preventDefault();
    }
    if (onEnterCondition(event)) {
      if (isEmptyElement(emails)) {
        setSubmitText(i18next.t('LawyerOnboarding:inviteUsers'));
      }

      const isInvalid = !!onEnterValidation && onEnterValidation()?.hasError;
      if (isInvalid) {
        const message = onEnterValidation()?.errorMessage;
        setError(INPUT_EMAIL, { type: 'focus', message }, { shouldFocus: true });
      } else {
        setValue(name, [...emails, { email: event.target.value, role, inviteId: uuidv4() }]);
      }
    }
  };

  const removeEmail = value => () => {
    if (emails.length === 1) {
      setSubmitText(i18next.t('LawyerOnboarding:skipStep'));
    }
    setValue(
      name,
      emails.filter(({ inviteId }) => inviteId !== value)
    );
  };

  return {
    options,
    setRole,
    onEnter,
    removeEmail,
    emails
  };
};
