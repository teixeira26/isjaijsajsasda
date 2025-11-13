import { shape, string } from 'prop-types';

export const note = shape({
  id: string,
  date: string,
  intervener: string,
  detail: string
});
