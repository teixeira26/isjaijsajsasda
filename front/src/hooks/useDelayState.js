import { useState } from 'react';

function useDelayState(defaultValue, delayProps, defaultDelay = 0) {
  const [state, setState] = useState(defaultValue);
  const [isChanging, setIsChanging] = useState(false);
  const onChange = value => {
    setIsChanging(true);
    setTimeout(() => {
      setIsChanging(false);
      setState(value);
    }, delayProps[value.toString()] || defaultDelay);
  };
  return [state, onChange, isChanging];
}

export default useDelayState;
