import { useState } from 'react';

export const useArray = (initialValue = []) => {
  const [array, setArray] = useState(initialValue);

  const isEmpty = () => array.length === 0;

  const push = element => setArray(prevState => prevState.concat(element));

  const exists = value => array.find(element => value === element);

  const remove = value => setArray(array.filter(element => element !== value));

  const removeByKey = (value, key) => setArray(array.filter(element => element[key] !== value));

  const removeByIndex = index => setArray(array.filter((_, i) => i !== index));

  const updateByIndex = index => newValue => {
    if (index <= array.length - 1) {
      const newArray = [...array];
      newArray[index] = newValue;
      setArray(newArray);
    }
  };

  const resetArray = () => setArray([]);

  return {
    values: array,
    isEmpty,
    remove,
    removeByIndex,
    removeByKey,
    push,
    exists,
    updateByIndex,
    resetArray
  };
};
