import qs from 'qs';

export const formatQueryParameters = queryParams => {
  const params = { ...queryParams };
  const filterParams = { ...queryParams.filter };
  params.filter = filterParams;
  return qs.stringify(params);
};
