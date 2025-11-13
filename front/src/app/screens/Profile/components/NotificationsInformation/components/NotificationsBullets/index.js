import { string } from 'prop-types';

function NotificationsBullets({ bullet, textBold, textNormal, finalText }) {
  return (
    <span className="mt-2 font-nunito text-sm text-neutral-700">
      {bullet}
      <span className="inline font-bold">{textBold}</span>
      <span className="inline font-normal">{textNormal}</span>
      <span className="inline font-bold">{finalText}</span>
    </span>
  );
}

NotificationsBullets.propTypes = {
  bullet: string,
  finalText: string,
  textBold: string,
  textNormal: string
};

export default NotificationsBullets;
