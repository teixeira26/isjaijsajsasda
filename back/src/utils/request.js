import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { CookieJar } from 'tough-cookie';
import qs from 'qs';

import { getFieldIfExists } from '#utils/object/index.js';

export const get = config => axios({ method: 'get', ...config });

export const post = config => axios({ method: 'post', ...config });

export const put = config => axios({ method: 'put', ...config });

export const createCookieJarClient = () => {
  const jar = new CookieJar();
  return wrapper(axios.create({ jar }));
};

const getRequestConfig = ({ cookies, headers, config }) => ({
  headers: { ...getFieldIfExists(cookies, 'Cookie'), ...headers },
  ...config
});

export const postWithSession = ({ client, url, data, cookies, headers, ...config }) =>
  client.post(url, qs.stringify(data), getRequestConfig({ cookies, headers, config }));

export const getWithSession = ({ client, url, cookies, headers, ...config }) =>
  client.get(url, getRequestConfig({ cookies, headers, config }));
