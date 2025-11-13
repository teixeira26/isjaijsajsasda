import { ILLUSTRATIONS } from './constants';

const Leafs = () => (
  <>
    {ILLUSTRATIONS.map(({ id, Illustration, className }) => (
      <Illustration key={id} className={className} />
    ))}
  </>
);

export default Leafs;
