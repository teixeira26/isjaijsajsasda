import { string } from 'prop-types';

function Detail({ description, detail }) {
  return (
    <div>
      <h className="text-sm font-bold">{detail}</h>
      <span>{description}</span>
    </div>
  );
}

Detail.propTypes = {
  description: string,
  detail: string
};

export default Detail;
