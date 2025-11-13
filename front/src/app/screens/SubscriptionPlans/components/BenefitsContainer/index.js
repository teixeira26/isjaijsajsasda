import { arrayOf, string } from 'prop-types';

function BenefitsContainer({ benefits }) {
  return (
    <div className="flex flex-col items-start justify-center gap-6 px-9 py-3">
      {benefits.map(({ Icon, text }) => (
        <div className="flex flex-row items-start justify-center gap-2" key={text}>
          <Icon className="h-6 w-6 stroke-neutral-700" />
          <span className="w-64 text-base font-normal text-neutral-700">{text}</span>
        </div>
      ))}
    </div>
  );
}

BenefitsContainer.propTypes = {
  benefits: arrayOf(string)
};

export default BenefitsContainer;
