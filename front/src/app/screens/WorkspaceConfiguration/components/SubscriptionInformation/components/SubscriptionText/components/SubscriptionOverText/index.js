import { string } from 'prop-types';

function SubscriptionOverText({ title, subtitle }) {
  return (
    <div className="flex flex-col items-start">
      <p className="font-bold leading-6 text-neutral-700">{title}</p>
      <p className="text-base font-normal leading-5 text-neutral-700">{subtitle}</p>
    </div>
  );
}

SubscriptionOverText.propTypes = {
  subtitle: string,
  title: string
};

export default SubscriptionOverText;
