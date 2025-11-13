import { string } from 'prop-types';

function Credential({ credential, color }) {
  return (
    <span
      className={`flex-column flex h-6 w-6 cursor-default items-center justify-center rounded text-[10px] font-extrabold leading-4 text-neutral-700 ${color}`}>
      {credential}
    </span>
  );
}

Credential.propTypes = {
  color: string,
  credential: string
};

export default Credential;
