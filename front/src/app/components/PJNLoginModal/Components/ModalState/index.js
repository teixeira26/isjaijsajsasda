import { bool, shape } from 'prop-types';

import PJNLoginState from '../PJNLoginState';

function ModalState({ modalStates, loading, error, success }) {
  return (
    <>
      {loading && <PJNLoginState {...modalStates.LOADING_MODAL} />}
      {error && <PJNLoginState {...modalStates.ERROR_MODAL} />}
      {success && <PJNLoginState {...modalStates.SUCCESS_MODAL} />}
    </>
  );
}

ModalState.propTypes = {
  error: bool,
  loading: bool,
  modalStates: shape({}),
  success: bool
};

export default ModalState;
