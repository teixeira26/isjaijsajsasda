import { string } from 'prop-types';
import cn from 'classnames';

import { alertBannerStyle } from './styles';
import { BANNER_LOGOS } from './constants';

function AlertBanner({ message, type = 'success', className }) {
  const Logo = BANNER_LOGOS[type];
  return (
    <div className={cn(alertBannerStyle({ intent: type }), className)}>
      <Logo className="h-10 w-10" />
      <h5 className="font-barlow text-base font-bold text-neutral-700">{message}</h5>
    </div>
  );
}

AlertBanner.propTypes = {
  className: string,
  message: string,
  type: string
};

export default AlertBanner;
