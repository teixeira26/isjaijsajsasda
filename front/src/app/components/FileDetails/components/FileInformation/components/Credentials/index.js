import { useMemo } from 'react';
import { func } from 'prop-types';
import i18next from 'i18next';

import { credentialsPropType } from '#propTypes/file';
import { getSlicedItems } from '#utils/array';
import { getCredentialItems } from '#components/Credentials/utils';
import Label from '#components/Label';
import { useHover } from '#hooks/useHover';

import { MAX_CREDENTIALS, MED_CREDENTIALS } from './constants';
import Credential from './Credential';

function Credentials({ credentials, onClick }) {
  const [isShown, setIsShown] = useHover();
  const currentCredentials = useMemo(() => {
    const maxCredentials = credentials?.length > MAX_CREDENTIALS ? MED_CREDENTIALS : MAX_CREDENTIALS;
    return credentials ? getSlicedItems(getCredentialItems(credentials), maxCredentials) : [];
  }, [credentials]);
  return (
    <div className="flex flex-row items-center gap-0.5">
      {currentCredentials.map(({ id, ...props }) => (
        <Credential key={id} {...props} />
      ))}
      {credentials?.length > MAX_CREDENTIALS && (
        <span
          onClick={onClick}
          onMouseEnter={setIsShown(true)}
          onMouseLeave={setIsShown(false)}
          className="flex-column relative flex h-6 w-6 cursor-pointer items-center justify-center rounded bg-neutral-300 text-[10px] font-extrabold leading-4 text-neutral-700">
          {`+${credentials?.length - MED_CREDENTIALS}`}
          <Label
            isShown={isShown}
            className="left-[50%]"
            label={i18next.t('FileDetails:seeAllCredentials')}
          />
        </span>
      )}
    </div>
  );
}

Credentials.propTypes = {
  credentials: credentialsPropType,
  onClick: func
};

export default Credentials;
