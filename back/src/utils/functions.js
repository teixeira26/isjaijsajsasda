export const composeMethods = method => functions =>
  functions.reduce((aFunction, anotherFunction, i) => x => {
    const result = aFunction(x);
    if (!result || typeof result[method] !== 'function') {    
      throw new Error(`composeMethods error: resultado en paso ${i} no es una Promesa ni tiene .${method}`);
    }
    return result[method](anotherFunction);
  });

export const executeNTimes = method => (n, func) => [...Array(n).keys()][method](item => func(item));

export const doNTimes = executeNTimes('forEach');

export const returnNMappedItems = executeNTimes('map');

export const reduceNItems = executeNTimes('reduce');
