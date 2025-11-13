import { useState, useMemo, useEffect } from 'react';

import { getOrder } from '#models/query';
import { ORDER } from '#constants/order';
import { useObject } from '#components/Table/hooks';
import { getInitialState } from '#components/Table/utils';

import { getCredentialHeaders, getCredentialItems } from './utils';

export const useSortValues = credentialsToDisplay => {
  const credentials = useMemo(() => getCredentialItems(credentialsToDisplay), [credentialsToDisplay]);

  const { values, setValues } = useObject(getInitialState(getCredentialHeaders(), ORDER.DESC));

  const [sortedCredentials, setSortedCredentials] = useState(credentials);

  const getFieldOrder = key => values[key] || ORDER.DESC;

  useEffect(() => {
    setSortedCredentials(credentials);
  }, [credentials]);

  const sortColumn = key => {
    setValues({
      [key]: getOrder(getFieldOrder(key))
    });

    const order = getFieldOrder(key);

    return setSortedCredentials(
      [...credentials].sort((a, b) => {
        const comparison = a[key].localeCompare(b[key]);
        return order === ORDER.DESC ? -comparison : comparison;
      })
    );
  };

  return {
    sortColumn,
    getFieldOrder,
    sortedCredentials
  };
};
