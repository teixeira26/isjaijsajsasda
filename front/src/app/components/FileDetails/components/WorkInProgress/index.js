import Lottie from 'lottie-react';

import animationData from './workinProgress.json';

// TODO: remove when all tabs components are developed
function WorkInProgress() {
  return <Lottie height={400} width={400} animationData={animationData} loop autoplay />;
}

export default WorkInProgress;
