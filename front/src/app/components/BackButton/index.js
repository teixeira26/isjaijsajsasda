import i18next from 'i18next';
import { string } from 'prop-types';
import { useHistory } from 'react-router-dom';
import { cx } from 'class-variance-authority';

import Button from '../Button';

import { ReactComponent as Arrow } from '#assets/arrow-2.svg';

function BackButton({ containerClassName }) {
  const { goBack } = useHistory();
  return (
    <div className={cx('flex h-9 w-full flex-row items-center', containerClassName)}>
      <Button
        onClick={goBack}
        onMouseDown={e => e.preventDefault()}
        className="flex h-9 cursor-pointer flex-row items-center rounded focus:ring-1 focus:ring-secondary-200 focus:ring-offset-3">
        <Arrow className="fill-neutral-700" />
        <h5 className="ml-2 font-barlow text-base font-semibold text-neutral-700">
          {i18next.t('Back:back')}
        </h5>
      </Button>
    </div>
  );
}

BackButton.propTypes = {
  containerClassName: string
};

export default BackButton;
