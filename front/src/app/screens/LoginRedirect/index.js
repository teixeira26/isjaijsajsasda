import React from 'react';

import LoadingWrapper from '#components/LoadingWrapper';

import { useLoginRedirect } from './hooks';

function LoginRedirect() {
  useLoginRedirect();

  return <LoadingWrapper loading />;
}

export default LoginRedirect;
