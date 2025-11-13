import axios from 'axios';
import toughCookie from 'tough-cookie';
import { wrapper } from 'axios-cookiejar-support';

jest.mock('axios-cookiejar-support');
jest.mock('axios');
jest.mock('tough-cookie');
toughCookie.CookieJar = jest.fn().mockImplementation(() => Promise.resolve());
wrapper.mockReturnValue({
  get: jest
    .fn()
    .mockImplementation(() => Promise.resolve({ data: '', headers: { 'set-cookie': ['cookie1;cookie2'] } })),
  post: jest.fn().mockImplementation(() => Promise.resolve({ data: '' }))
});
axios.post = jest.fn().mockImplementation(() => Promise.resolve({}));
axios.create = jest.fn().mockImplementation(() => Promise.resolve({}));
axios.get = jest.fn().mockImplementation(() => Promise.resolve({ data: '', headers: { 'set-cookie': '' } }));
